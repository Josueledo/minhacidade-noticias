"""Reserva o CPF das contas que já existiam antes da regra "um CPF por conta".
Roda no Cloud Shell com as credenciais do dono do projeto. Não mostra nenhum CPF na tela."""
import json, subprocess, urllib.request, urllib.error
T = subprocess.check_output(["gcloud", "auth", "print-access-token"]).decode().strip()
B = "https://firestore.googleapis.com/v1/projects/chat-app-cda8b/databases/(default)/documents"
def req(m, u, d=None):
    r = urllib.request.Request(u, method=m, data=json.dumps(d).encode() if d else None, headers={"Authorization": "Bearer " + T, "Content-Type": "application/json"})
    try: return json.load(urllib.request.urlopen(r))
    except urllib.error.HTTPError as e: return {"error": e.code}
users, tok = [], ""
while True:
    d = req("GET", B + "/users?pageSize=300" + ("&pageToken=" + tok if tok else ""))
    users += d.get("documents", []); tok = d.get("nextPageToken")
    if not tok: break
ok = dup = sem = 0
for u in users:
    uid, cpf = u["name"].split("/")[-1], u.get("fields", {}).get("cpf", {}).get("stringValue")
    if not cpf: sem += 1; continue
    r = req("POST", B + "/cpfs?documentId=" + cpf, {"fields": {"uid": {"stringValue": uid}}})
    if "error" in r:
        dono = req("GET", B + "/cpfs/" + cpf).get("fields", {}).get("uid", {}).get("stringValue")
        if dono == uid: ok += 1
        else: dup += 1; print("CPF repetido entre as contas", uid, "e", dono)
    else: ok += 1
print(f"Contas: {len(users)} | CPFs reservados: {ok} | sem CPF ainda: {sem} | repetidos: {dup}")
