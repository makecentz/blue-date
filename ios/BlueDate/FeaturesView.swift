import AppIntents
import SwiftUI

struct FeaturesView: View {
    private let lock = AppLock.shared
    @State private var problem: String?
    @State private var showsCheckIn = false
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        NavigationStack {
            Form {
                SwiftUI.Section {
                    Toggle("Lock with Face ID", isOn: Binding(
                        get: { lock.isOn },
                        set: { on in Task { problem = await lock.set(on) } }))
                    if let problem { Text(problem).foregroundStyle(.red) }
                } footer: {
                    Text("Asks for Face ID or your passcode when you come back, and hides Blue Date in the app switcher.")
                }
                SwiftUI.Section {
                    Button("Date check-in") { showsCheckIn = true }
                } footer: {
                    Text("Have your iPhone ask if you’re OK during a date.")
                }
                SwiftUI.Section {
                    Text("“Open my messages in Blue Date”")
                    Text("“Set a date check-in with Blue Date”")
                    ShortcutsLink()
                } header: {
                    Text("Ask Siri")
                }
            }
            .navigationTitle("iPhone features")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .confirmationAction) { Button("Done") { dismiss() } } }
        }
        .sheet(isPresented: $showsCheckIn) { CheckInView(details: nil) }
        .tint(Color(brandBlue))
    }
}
