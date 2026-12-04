# Staging compatibility build based on Saleor 3.23.51

The upstream release mirror `saleor/3.23.51` remains at the official commit
`c40801a170d1079846b7fad399e4237617be3fb8`. This separate staging branch changes
three dependency locks so the image can pass the existing publication scan:

| Package | Upstream lock | Staging lock | Reason |
| --- | --- | --- | --- |
| lxml | 4.9.4 | 6.2.0 | XML parser security fixes, including CVE-2026-41066 |
| oauthlib | 4.0.0 | 4.0.1 | Device-code validation, CVE-2026-49272 |
| setuptools | 78.1.1 | 80.10.2 | Updated vendored jaraco.context and wheel, CVE-2026-23949 and CVE-2026-24049 |

Authorize.Net 1.1.6 declares `lxml==4.*`; an explicit uv override selects the
fixed parser without removing the gateway. Its XML serialization and email HTML
conversion paths require regression testing. Setuptools stays below 81 to retain
the `pkg_resources` interface required by the existing Razorpay SDK. Version
80.10.2 vendors jaraco.context 6.1.0 and wheel 0.46.3.

The lxml release has an explicit security exception to the usual three-week
dependency cooldown. Other packages retain their cutoff. The outdated oauthlib
4.0.0 cutoff is removed; 4.0.1 is older than the ordinary cooldown.

References: [lxml 6.2.0](https://github.com/lxml/lxml/releases/tag/lxml-6.2.0),
[OAuthLib 4.0.1](https://github.com/oauthlib/oauthlib/releases/tag/v4.0.1),
[Setuptools 80.10.2](https://github.com/pypa/setuptools/releases/tag/v80.10.2).

This branch does not rewrite a release mirror or a production source branch.
It does not authorize promotion: the resulting image must pass the unchanged
scan, integration tests and an isolated migration rehearsal on current staging
data before a live rollout. A fresh encrypted checkpoint is required for rollback.
