#!/bin/bash
source /home/pomidor/.nvm/nvm.sh
export ROOT_URL=https://pomidor.patrykmalinowski.com
export PORT=3000
export MONGO_URL=mongodb://localhost:27017/pomidor
export METEOR_SETTINGS=`cat settings.json`
export HTTP_FORWARDED_COUNT=1
(cd bundle && exec node main.js)