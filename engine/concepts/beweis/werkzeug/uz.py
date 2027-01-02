# uz.py <tar.zst> <folder>
import sys,tarfile,zstandard
with open(sys.argv[1],"rb") as h, zstandard.ZstdDecompressor().stream_reader(h) as r, tarfile.open(fileobj=r,mode="r|") as t: t.extractall(sys.argv[2],filter="data")
