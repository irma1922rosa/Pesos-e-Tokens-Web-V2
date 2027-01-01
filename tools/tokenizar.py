import re
TOKEN_RE=re.compile(r"[a-zà-öø-ÿ]+(?:[-'][a-zà-öø-ÿ]+)*|\d+(?:[.,]\d+)?|[.!?…]+|[,;:()«»\"“”\-—]")
def tokens(text):
    return TOKEN_RE.findall(text.lower())
OLD=[(r"ph","f"),(r"th","t"),(r"y","i"),(r"ll","l"),(r"mm","m"),(r"nn","n"),(r"pp","p"),(r"tt","t"),(r"cc","c"),(r"ff","f"),(r"gg","g"),(r"sc(?=[ei])","c"),(r"ç(?=[ei])","c")]
def normalize_old(t):
    for a,b in OLD: t=re.sub(a,b,t)
    return t
