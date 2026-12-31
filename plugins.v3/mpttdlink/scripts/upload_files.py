#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把本地若干文件打包上传到 NAS 指定目录（gzip+base64 分块，规避单条命令长度上限）。

用法:
    python3 scripts/upload_files.py --dest <源码目录> \
        --files README.md scripts/deploy.sh tests/test_static_invariants.py
"""
import argparse
import base64
import gzip
import io
import os
import subprocess
import sys
import tarfile

UGR = os.path.expanduser("~/.local/bin/nas-ssh-helper.py")
CHUNK = 16000
REMOTE = "/tmp/_upload.tar.gz.b64"


def ugr(cmd, sudo=False):
    args = [sys.executable, UGR]
    if sudo:
        args.append("--sudo")
    args.append(cmd)
    p = subprocess.run(args, capture_output=True, text=True, timeout=300)
    if p.returncode != 0:
        print(p.stdout[-1500:])
        print(p.stderr[-1500:], file=sys.stderr)
        raise SystemExit(f"远端命令失败 rc={p.returncode}: {cmd[:100]}")
    return p.stdout


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dest", required=True)
    ap.add_argument("--files", nargs="+", required=True)
    ap.add_argument("--sudo", action="store_true")
    args = ap.parse_args()

    buf = io.BytesIO()
    with tarfile.open(fileobj=buf, mode="w:gz") as tar:
        for f in args.files:
            if not os.path.isfile(f):
                raise SystemExit(f"本地文件不存在: {f}")
            # 只取文件名：--dest 已是目标目录，若保留本地相对路径
            # （如 tests/foo.py）会在 dest 下重建 tests/ 子目录。
            tar.add(f, arcname=os.path.basename(f))
    data = buf.getvalue()
    b64 = base64.b64encode(data).decode()
    print(f"打包 {len(args.files)} 个文件, gzip {len(data)} 字节, b64 {len(b64)}")

    ugr(f"rm -f {REMOTE}; : > {REMOTE}", sudo=args.sudo)
    chunks = [b64[i:i + CHUNK] for i in range(0, len(b64), CHUNK)]
    for i, c in enumerate(chunks, 1):
        ugr("printf '%s' '" + c + f"' >> {REMOTE}", sudo=args.sudo)
        print(f"  块 {i}/{len(chunks)}")
    out = ugr(f"base64 -d {REMOTE} > /tmp/_upload.tar.gz && tar xzf /tmp/_upload.tar.gz -C {args.dest} && echo EXTRACT_OK && ls -la {args.dest}", sudo=args.sudo)
    print(out.strip()[-1500:])


if __name__ == "__main__":
    main()
