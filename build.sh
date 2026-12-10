#!/bin/bash
meteor build ./release --architecture os.linux.x86_64
if [ -f "release/pomidorng.tar.gz" ]; then
 mv "release/pomidorng.tar.gz" "release/pomidor.tar.gz"
fi