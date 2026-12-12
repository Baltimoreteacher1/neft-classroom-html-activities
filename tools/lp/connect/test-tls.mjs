import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export function ephemeralLoopbackTls() {
  const temp = mkdtempSync(join(tmpdir(), "tlp-connect-https-"));
  try {
    const keyFile = join(temp, "tls-key.pem");
    const certFile = join(temp, "tls-certificate.pem");
    execFileSync(
      "openssl",
      [
        "req",
        "-x509",
        "-nodes",
        "-newkey",
        "rsa:2048",
        "-days",
        "1",
        "-subj",
        "/CN=localhost",
        "-keyout",
        keyFile,
        "-out",
        certFile,
      ],
      { stdio: "ignore" },
    );
    return { key: readFileSync(keyFile), cert: readFileSync(certFile) };
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}
