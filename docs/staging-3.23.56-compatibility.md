# Staging compatibility build based on Saleor 3.23.56

This candidate builds on the official Saleor 3.23.56 commit
`db84d73a152c7e6f6a38af9ca80217ed0d3b63a4`. The official release mirror remains
unchanged. The separate staging candidate retains the security-fixed lxml
6.2.0 and setuptools 80.10.2 dependencies used by the previous staging build.
OAuthLib 4.0.1 is already included in the upstream lock.

Authorize.Net pins lxml 4.x, so the uv override selects the fixed parser for
that dependency. Setuptools remains below 81 because the Razorpay SDK requires
`pkg_resources`. The dependency cutoff remains in force.

The central enversio-ops build must independently build, scan and sign the
candidate. Rehearse the resulting immutable image against a current staging
database copy and verify authentication, storefront and Connector integration
before promotion. This source selection does not authorize deployment.
