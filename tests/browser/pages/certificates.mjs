// Short-lived test authorities and server certificates, made fresh for each run.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const windows = "C:/Program Files/Git/usr/bin/openssl.exe";
const openssl = (...args) =>
  execFileSync(existsSync(windows) ? windows : "openssl", args, { stdio: "pipe" });

/** A certificate authority with no revocation list, as Tutti's is. */
export function authority(folder, name = "authority") {
  mkdirSync(folder, { recursive: true });
  const [key, pem] = [join(folder, name + ".key"), join(folder, name + ".pem")];
  openssl(
    "req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "2", "-subj", "/CN=Guizzo test " + name,
    "-addext", "basicConstraints=critical,CA:TRUE", "-addext", "keyUsage=critical,keyCertSign",
    "-keyout", key, "-out", pem,
  );
  return { folder, name, key, pem };
}

/** A server certificate for one host name, signed by the authority. */
export function certificate(by, { host = "localhost", expired = false } = {}) {
  const base = join(by.folder, by.name + "-" + host + (expired ? "-expired" : ""));
  writeFileSync(base + ".ext", `subjectAltName=DNS:${host}\nextendedKeyUsage=serverAuth\n`);
  openssl("req", "-newkey", "rsa:2048", "-nodes", "-subj", "/CN=" + host, "-keyout", base + ".key", "-out", base + ".csr");
  openssl(
    "x509", "-req", "-in", base + ".csr", "-CA", by.pem, "-CAkey", by.key, "-CAcreateserial", "-extfile", base + ".ext",
    ...(expired ? ["-not_before", "20200101000000Z", "-not_after", "20200102000000Z"] : ["-days", "1"]),
    "-out", base + ".pem",
  );
  return {
    key: readFileSync(base + ".key"),
    cert: readFileSync(base + ".pem"),
    files: { certificate: base + ".pem", key: base + ".key" },
  };
}
