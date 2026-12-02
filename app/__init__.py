"""App package initialization."""

import os
import ssl

try:
    import certifi

    if not os.environ.get("SSL_CERT_FILE"):
        os.environ["SSL_CERT_FILE"] = certifi.where()

    def _certifi_https_context(*args: object, **kwargs: object) -> ssl.SSLContext:
        return ssl.create_default_context(cafile=certifi.where())

    # Configure default HTTPS context with certifi CA bundle on platforms like macOS
    ssl._create_default_https_context = _certifi_https_context  # type: ignore[assignment]
except Exception:
    pass

