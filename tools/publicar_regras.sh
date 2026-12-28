#!/bin/bash
# Publica firestore.rules no projeto (rodar no Cloud Shell, dentro da pasta do repositório).
set -e
T=$(gcloud auth print-access-token); P=projects/chat-app-cda8b; U=https://firebaserules.googleapis.com/v1
python3 -c "import json;print(json.dumps({'source':{'files':[{'name':'firestore.rules','content':open('firestore.rules').read()}]}}))" > /tmp/regras.json
R=$(curl -s -X POST -H "Authorization: Bearer $T" -H "Content-Type: application/json" -d @/tmp/regras.json $U/$P/rulesets | python3 -c "import sys,json;d=json.load(sys.stdin);print(d.get('name') or 'ERRO '+json.dumps(d))")
case "$R" in ERRO*) echo "$R"; exit 1;; esac
curl -s -X PATCH -H "Authorization: Bearer $T" -H "Content-Type: application/json" -d "{\"release\":{\"name\":\"$P/releases/cloud.firestore\",\"rulesetName\":\"$R\"}}" $U/$P/releases/cloud.firestore | grep -q updateTime && echo "REGRAS PUBLICADAS: $R"
