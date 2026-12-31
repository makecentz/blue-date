import UIKit

let brandBlue = UIColor(red: 0x1E / 255, green: 0x5E / 255, blue: 1, alpha: 1)
private let brandInk = UIColor(red: 0x0A / 255, green: 0x1B / 255, blue: 0x3D / 255, alpha: 1)

/// Covers the page while it first loads and when Blue Date can't be reached.
final class CoverView: UIView {
    var onRetry: (() -> Void)?
    private let spinner = UIActivityIndicatorView(style: .medium)
    private let message = UIStackView()
    private let recovery = UIScrollView()
    private let logo = UIImageView(image: UIImage(named: "LaunchLogo"))

    init() {
        super.init(frame: .zero)
        backgroundColor = UIColor(named: "LaunchBackground")
        logo.contentMode = .scaleAspectFit
        spinner.color = brandBlue

        let title = UILabel()
        title.text = "Can’t connect"
        title.font = .preferredFont(forTextStyle: .title2)
        title.accessibilityTraits = .header
        let detail = UILabel()
        detail.text = "Check your connection and try again."
        detail.font = .preferredFont(forTextStyle: .body)
        for label in [title, detail] {
            label.textColor = brandInk
            label.adjustsFontForContentSizeCategory = true
            label.numberOfLines = 0
            label.textAlignment = .center
        }
        var style = UIButton.Configuration.filled()
        style.title = "Try again"
        style.baseBackgroundColor = brandBlue
        style.cornerStyle = .capsule
        style.contentInsets = .init(top: 14, leading: 28, bottom: 14, trailing: 28)
        let retry = UIButton(configuration: style, primaryAction: UIAction { [weak self] _ in self?.onRetry?() })

        message.axis = .vertical
        message.alignment = .center
        message.spacing = 12
        let emblem = UIImageView(image: logo.image)
        emblem.contentMode = .scaleAspectFit
        [emblem, title, detail, retry].forEach(message.addArrangedSubview)
        message.setCustomSpacing(24, after: detail)

        // Keep the retry action reachable in landscape and at large text sizes.
        recovery.contentInsetAdjustmentBehavior = .never
        let content = UIView()
        recovery.addSubview(content)
        content.addSubview(message)
        content.translatesAutoresizingMaskIntoConstraints = false
        message.translatesAutoresizingMaskIntoConstraints = false
        let fit = content.heightAnchor.constraint(equalTo: recovery.frameLayoutGuide.heightAnchor)
        fit.priority = .defaultLow
        for subview in [logo, spinner, recovery] {
            subview.translatesAutoresizingMaskIntoConstraints = false
            addSubview(subview)
        }
        NSLayoutConstraint.activate([
            logo.centerXAnchor.constraint(equalTo: centerXAnchor),
            logo.centerYAnchor.constraint(equalTo: centerYAnchor),
            spinner.centerXAnchor.constraint(equalTo: centerXAnchor),
            spinner.topAnchor.constraint(equalTo: logo.bottomAnchor, constant: 24),
            recovery.topAnchor.constraint(equalTo: safeAreaLayoutGuide.topAnchor),
            recovery.bottomAnchor.constraint(equalTo: safeAreaLayoutGuide.bottomAnchor),
            recovery.leadingAnchor.constraint(equalTo: safeAreaLayoutGuide.leadingAnchor),
            recovery.trailingAnchor.constraint(equalTo: safeAreaLayoutGuide.trailingAnchor),
            content.topAnchor.constraint(equalTo: recovery.contentLayoutGuide.topAnchor),
            content.bottomAnchor.constraint(equalTo: recovery.contentLayoutGuide.bottomAnchor),
            content.leadingAnchor.constraint(equalTo: recovery.contentLayoutGuide.leadingAnchor),
            content.trailingAnchor.constraint(equalTo: recovery.contentLayoutGuide.trailingAnchor),
            content.widthAnchor.constraint(equalTo: recovery.frameLayoutGuide.widthAnchor),
            content.heightAnchor.constraint(greaterThanOrEqualTo: recovery.frameLayoutGuide.heightAnchor),
            fit,
            emblem.heightAnchor.constraint(equalToConstant: 88),
            emblem.widthAnchor.constraint(equalToConstant: 88),
            message.centerYAnchor.constraint(equalTo: content.centerYAnchor),
            message.topAnchor.constraint(greaterThanOrEqualTo: content.topAnchor, constant: 16),
            message.leadingAnchor.constraint(equalTo: content.leadingAnchor, constant: 24),
            message.trailingAnchor.constraint(equalTo: content.trailingAnchor, constant: -24),
        ])
        showLoading()
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError() }

    func showLoading() {
        isHidden = false
        logo.isHidden = false
        recovery.isHidden = true
        spinner.startAnimating()
    }

    func showFailure() {
        isHidden = false
        logo.isHidden = true
        recovery.isHidden = false
        recovery.contentOffset = .zero
        spinner.stopAnimating()
        UIAccessibility.post(notification: .screenChanged, argument: message)
    }
}

/// Names the site and offers a way back while a Stripe page is open inside the app.
final class AwayBar: UIView {
    var onReturn: (() -> Void)?
    var host: String? { didSet { hostLabel.text = host } }
    private let hostLabel = UILabel()

    init() {
        super.init(frame: .zero)
        backgroundColor = .white
        var style = UIButton.Configuration.plain()
        style.title = "Blue Date"
        style.image = UIImage(systemName: "chevron.backward")
        style.imagePadding = 4
        style.baseForegroundColor = brandBlue
        let back = UIButton(configuration: style, primaryAction: UIAction { [weak self] _ in self?.onReturn?() })
        back.accessibilityLabel = "Back to Blue Date"
        back.setContentCompressionResistancePriority(.required, for: .horizontal)

        hostLabel.font = .preferredFont(forTextStyle: .footnote)
        hostLabel.adjustsFontForContentSizeCategory = true
        hostLabel.textColor = brandInk
        hostLabel.textAlignment = .right
        hostLabel.lineBreakMode = .byTruncatingHead

        let row = UIStackView(arrangedSubviews: [back, hostLabel])
        row.spacing = 12
        row.translatesAutoresizingMaskIntoConstraints = false
        addSubview(row)
        NSLayoutConstraint.activate([
            row.topAnchor.constraint(equalTo: safeAreaLayoutGuide.topAnchor),
            row.bottomAnchor.constraint(equalTo: bottomAnchor),
            row.leadingAnchor.constraint(equalTo: safeAreaLayoutGuide.leadingAnchor, constant: 4),
            row.trailingAnchor.constraint(equalTo: safeAreaLayoutGuide.trailingAnchor, constant: -16),
            row.heightAnchor.constraint(greaterThanOrEqualToConstant: 44),
        ])
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError() }
}
