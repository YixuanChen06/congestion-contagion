# Build from the four v6 files only. No pickle evaluation or model artifacts.
from pathlib import Path
import numpy as np
import gzip, codecs, hashlib, io, re, sys

src = Path(sys.argv[1])
out = Path("observations")
hashes = {
    "METR-LA.csv": "7c463fcbd28ecc6c9cd93e1ca120aaaa",
    "PEMS-BAY.csv": "c8dea58987a5882e946217c22fdb8256",
    "adj_mx_METR-LA.pkl": "55996dfce3e39cc981e6e42e3f427da8",
    "adj_mx_PEMS-BAY.pkl": "55d25daceac847312b7748c59ded6f77",
}


def verified(name):
    b = (src / name).read_bytes()
    if hashlib.md5(b).hexdigest() != hashes[name]:
        raise ValueError("Zenodo v6 checksum mismatch: " + name)
    return b


def store(name, arr):
    buf = io.BytesIO()
    np.save(buf, np.ascontiguousarray(arr, dtype="<f4"), allow_pickle=False)
    data = gzip.compress(buf.getvalue(), compresslevel=6, mtime=0)
    (out / (name + ".bin")).write_bytes(data)
    print(name, arr.shape, len(data))


def adj(name, n, ids):
    # Protocol 0 has one escaped binary matrix line. Only read that literal.
    raw = verified("adj_mx_" + name + ".pkl")
    if re.findall(rb"(?m)^a?S'([0-9]+)'$", raw)[:n] != ids:
        raise ValueError("sensor order mismatch")
    line = max(raw.splitlines(), key=len)
    if not line.startswith(b"S'") or not line.endswith(b"'"):
        raise ValueError("unexpected matrix format")
    return np.frombuffer(codecs.escape_decode(line[2:-1])[0], dtype="<f4").reshape(n, n)


def convert(name, n, steps):
    key = name.lower().replace("-", "_")
    raw = verified(name + ".csv")
    speeds = np.loadtxt(
        io.BytesIO(raw), delimiter=",", skiprows=1, usecols=range(1, n + 1), dtype="<f4"
    )
    if speeds.shape != (steps, n):
        raise ValueError(speeds.shape)
    a = adj(name, n, raw.splitlines()[0].split(b",")[1:])
    for data in [a, speeds]:
        if not np.isfinite(data).all() or (data < 0).any():
            raise ValueError("invalid values")
    store(key + "_speed", speeds)
    store(key + "_adj", a)
    if n == 207:
        if not raw.splitlines()[2016].startswith(b"2012-03-07 23:55:00,"):
            raise ValueError("unexpected week")
        store("week_speed", speeds[:2016])


if __name__ == "__main__":
    out.mkdir(exist_ok=True)
    convert("METR-LA", 207, 34272)
    convert("PEMS-BAY", 325, 52116)
