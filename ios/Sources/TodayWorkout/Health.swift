import Foundation
import HealthKit

/// Apple 健康：寫入重訓與跑步、讀取體重和其他 App 或器材記錄的跑步（含跑步機步行）。只有使用者在「我的」打開後，網頁才會送訊息過來。
@MainActor
final class Health {
    private let store = HKHealthStore()
    private let distance = HKQuantityType(.distanceWalkingRunning)
    private let weight = HKQuantityType(.bodyMass)
    private let energy = HKQuantityType(.activeEnergyBurned)
    private let reply: (String) -> Void // 傳 JSON 給 app.js 的 window.nativeHealth
    private var last: Task<Void, Never>?

    init(reply: @escaping (String) -> Void) { self.reply = reply }

    func handle(_ body: [String: Any]) {
        let id = body["id"] as? String ?? ""
        switch body["op"] as? String {
        case "save":
            guard !id.isEmpty, let start = body["start"] as? Double, let end = body["end"] as? Double, end > start else { return }
            let workout = Workout(
                id: id, name: body["name"] as? String ?? "", isRun: body["kind"] as? String == "run",
                indoor: body["indoor"] as? Bool ?? true, km: body["km"] as? Double ?? 0,
                start: Date(timeIntervalSince1970: start / 1000), end: Date(timeIntervalSince1970: end / 1000))
            enqueue { try await self.save(workout) }
        case "delete":
            guard !id.isEmpty else { return }
            enqueue { try await self.delete(self.written(id)) }
        case "sync":
            let anchor = body["anchor"] as? String ?? ""
            enqueue { try await self.sync(since: anchor) }
        default:
            break
        }
    }

    private struct Workout {
        let id: String, name: String, isRun: Bool, indoor: Bool, km: Double, start: Date, end: Date
    }

    /// 一件一件做，連續修改同一筆時才不會重複寫入
    private func enqueue(_ work: @escaping @MainActor () async throws -> Void) {
        let previous = last
        last = Task {
            await previous?.value
            do {
                guard HKHealthStore.isHealthDataAvailable() else { throw HKError(.errorHealthDataUnavailable) }
                // 已經問過就不會再跳出詢問
                try await store.requestAuthorization(toShare: [.workoutType(), distance], read: [weight, .workoutType(), distance, energy])
                try await work()
            } catch {
                print("Apple 健康：\(error)")
                let denied = (error as? HKError)?.code == .errorAuthorizationDenied
                reply(#"{"error":"\#(denied ? "denied" : "failed")"}"#)
            }
        }
    }

    private func save(_ w: Workout) async throws {
        let old = try await written(w.id)
        let config = HKWorkoutConfiguration()
        config.activityType = w.isRun ? .running : .traditionalStrengthTraining
        config.locationType = w.indoor ? .indoor : .outdoor

        let builder = HKWorkoutBuilder(healthStore: store, configuration: config, device: .local())
        try await builder.beginCollection(at: w.start)
        if w.isRun, w.km > 0, store.authorizationStatus(for: distance) == .sharingAuthorized {
            try await builder.addSamples([HKQuantitySample(
                type: distance, quantity: HKQuantity(unit: .meterUnit(with: .kilo), doubleValue: w.km),
                start: w.start, end: w.end, metadata: [HKMetadataKeyExternalUUID: w.id])])
        }
        try await builder.addMetadata([
            HKMetadataKeyExternalUUID: w.id, HKMetadataKeyWorkoutBrandName: w.name, HKMetadataKeyIndoorWorkout: w.indoor,
        ])
        try await builder.endCollection(at: w.end)
        _ = try await builder.finishWorkout()
        try await delete(old) // 新的寫好才刪舊的，中途失敗也不會兩邊都沒有
    }

    /// 這個 App 之前用同一個 id 寫入的資料
    private func written(_ id: String) async throws -> [HKSample] {
        let mine = NSCompoundPredicate(andPredicateWithSubpredicates: [
            HKQuery.predicateForObjects(from: .default()),
            HKQuery.predicateForObjects(withMetadataKey: HKMetadataKeyExternalUUID, allowedValues: [id]),
        ])
        return try await HKSampleQueryDescriptor(
            predicates: [.sample(type: .workoutType(), predicate: mine), .sample(type: distance, predicate: mine)],
            sortDescriptors: []
        ).result(for: store)
    }

    private func delete(_ samples: [HKSample]) async throws {
        if !samples.isEmpty { try await store.delete(samples) }
    }

    /// 近一年由其他來源（跑步機感應、Apple Watch…）記錄的跑步。跑步機速度慢時會記成「室內步行」，也要算；戶外散步不算。每次全送，由網頁用 id 排除帶入過的。
    private func otherRuns(since start: Date) async throws -> [[String: Any]] {
        let others = NSCompoundPredicate(andPredicateWithSubpredicates: [
            NSCompoundPredicate(orPredicateWithSubpredicates: [
                HKQuery.predicateForWorkouts(with: .running), HKQuery.predicateForWorkouts(with: .walking),
            ]),
            HKQuery.predicateForSamples(withStart: start, end: nil),
            NSCompoundPredicate(notPredicateWithSubpredicate: HKQuery.predicateForObjects(from: .default())),
        ])
        let runs = try await HKSampleQueryDescriptor(
            predicates: [.workout(others)], sortDescriptors: [SortDescriptor(\.endDate)]
        ).result(for: store)
        return runs.filter {
            $0.workoutActivityType == .running || $0.metadata?[HKMetadataKeyIndoorWorkout] as? Bool == true
        }.map {
            // 有些舊的 App 只寫總距離和總大卡，沒有樣本
            let length = $0.statistics(for: distance)?.sumQuantity() ?? $0.totalDistance
            let burned = $0.statistics(for: energy)?.sumQuantity() ?? $0.totalEnergyBurned
            return [
                "id": $0.uuid.uuidString, "sec": $0.duration.rounded(),
                "end": ($0.endDate.timeIntervalSince1970 * 1000).rounded(),
                "km": length?.doubleValue(for: .meterUnit(with: .kilo)) ?? 0,
                "kcal": burned?.doubleValue(for: .kilocalorie()) ?? 0,
                "indoor": $0.metadata?[HKMetadataKeyIndoorWorkout] as? Bool ?? true,
            ]
        }
    }

    /// 體重只送上次之後新增的。anchor 由網頁和紀錄存在一起，還原備份或清除資料後才會一致。
    private func sync(since anchor: String) async throws {
        let old = Data(base64Encoded: anchor).flatMap {
            try? NSKeyedUnarchiver.unarchivedObject(ofClass: HKQueryAnchor.self, from: $0)
        }
        let result = try await HKAnchoredObjectQueryDescriptor(
            predicates: [.quantitySample(type: weight)], anchor: old
        ).result(for: store)
        let yearAgo = Date.now.addingTimeInterval(-365 * 86400)
        let weights = result.addedSamples.filter { $0.startDate > yearAgo }.sorted { $0.startDate < $1.startDate }.map {
            ["t": ($0.startDate.timeIntervalSince1970 * 1000).rounded(), "kg": $0.quantity.doubleValue(for: .gramUnit(with: .kilo))]
        }
        let message: [String: Any] = [
            "anchor": try NSKeyedArchiver.archivedData(withRootObject: result.newAnchor, requiringSecureCoding: true).base64EncodedString(),
            "canWrite": store.authorizationStatus(for: .workoutType()) == .sharingAuthorized,
            "weights": weights,
            "runs": try await otherRuns(since: yearAgo),
        ]
        reply(String(decoding: try JSONSerialization.data(withJSONObject: message), as: UTF8.self))
    }
}
