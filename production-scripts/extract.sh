#!/bin/bash
source /home/pomidor/.nvm/nvm.sh
if [ -f "bundle.old" ]; then
	echo "Found bundle.old, deleting"
	rm -rf bundle.old
fi
if [ -f "bundle" ]; then
	echo "Found bundle, renaming to bundle.old"
	mv bundle bundle.old
fi
tar xf pomidor.tar.gz --directory=.
(cd bundle/programs/server && npm install --production)