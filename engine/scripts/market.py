"""
Measures the public market of Roblox for research/market.json. Costs nothing, needs no
account and stores no names in the repository: raw answers stay in the folder it is
started in, only sums and shares get written. Start it in an empty folder outside of
the repository, one step after the other, each goes on where it stopped:

  python3 <engine>/scripts/market.py find        about 25 minutes
  python3 <engine>/scripts/market.py facts       about 15 minutes
  python3 <engine>/scripts/market.py deep 1500   about 25 minutes, badges and passes
  python3 <engine>/scripts/market.py pack        writes research/market.json
"""
import pathlib,json,re,sys,time,uuid,threading,urllib.request,urllib.parse,urllib.error,os,collections
from concurrent.futures import ThreadPoolExecutor
HERE=pathlib.Path(__file__).resolve().parent.parent
lock=threading.Lock(); last=collections.defaultdict(float); gap=collections.defaultdict(lambda:.3)
def get(url,tries=6):
    host=url.split('/')[2]
    for k in range(tries):
        with lock:
            now=time.time(); t=max(now,last[host]+gap[host]); last[host]=t
        time.sleep(max(0,t-time.time()))
        try:
            with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0','Accept':'application/json'}),timeout=25) as r: return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code==429:
                gap[host]=min(2.5,gap[host]*1.25); time.sleep(5*(k+1)); continue
            if e.code in(400,403,404): return None
            time.sleep(2)
        except Exception: time.sleep(2)
    return None
def load(p,d):
    return json.load(open(p)) if os.path.exists(p) else d
def save(p,d):
    json.dump(d,open(p+'.t','w'),ensure_ascii=False); os.replace(p+'.t',p)
W=(HERE/'research/market-words.txt').read_text().split('\n'); W=[w.strip() for w in W if w.strip()]
step=sys.argv[1]
if step=='find':
    found=load('found.json',{}); done=set(load('done.json',[]))
    S=str(uuid.uuid4())
    if '#sorts' not in done:
        for q in ('country=all','country=us','country=de','country=br'):
            for dev in('computer','phone'):
                r=get(f'https://apis.roblox.com/explore-api/v1/get-sorts?sessionId={S}&device={dev}&{q}') or {}
                for s in r.get('sorts',[]):
                    if s.get('contentType')!='Games' and not s.get('games'): continue
                    r2=get(f"https://apis.roblox.com/explore-api/v1/get-sort-content?sessionId={S}&sortId={s['sortId']}&device={dev}&{q}") or {}
                    for g in (r2.get('games') or s.get('games') or []): found.setdefault(str(g['universeId']),[]).append('#'+s['sortId'])
        done.add('#sorts'); print('sorts',len(found),flush=True)
    def one(w):
        tok=''; out=[]
        for _ in range(3):
            r=get(f'https://apis.roblox.com/search-api/omni-search?searchQuery={urllib.parse.quote(w)}&sessionId={S}&pageType=all'+(f'&pageToken={urllib.parse.quote(tok)}' if tok else ''))
            if not r: break
            for g in r.get('searchResults',[]):
                if g.get('contentGroupType')=='Game':
                    for c in g.get('contents',[]):
                        if c.get('universeId') and not c.get('isSponsored'): out.append((c['universeId'],c.get('playerCount') or 0))
            tok=r.get('nextPageToken')
            if not tok: break
        return w,out
    todo=[w for w in W if w not in done]
    with ThreadPoolExecutor(6) as ex:
        for i,(w,out) in enumerate(ex.map(one,todo)):
            for u,_ in out: found.setdefault(str(u),[]).append(w)
            done.add(w)
            if i%40==39: save('found.json',found); save('done.json',list(done)); print(i+1,len(todo),len(found),dict(gap),flush=True)
    save('found.json',found); save('done.json',list(done)); print('found',len(found))
if step=='facts':
    found=load('found.json',{}); facts=load('facts.json',{})
    ids=[u for u in found if u not in facts]
    def one(b):
        q=','.join(b); a=get('https://games.roblox.com/v1/games?universeIds='+q) or {}; v=get('https://games.roblox.com/v1/games/votes?universeIds='+q) or {}
        vv={str(x['id']):(x['upVotes'],x['downVotes']) for x in v.get('data',[])}
        o={}
        for g in a.get('data',[]):
            u=str(g['id']); o[u]={k:g.get(k) for k in('rootPlaceId','name','description','playing','visits','maxPlayers','created','updated','genre_l1','genre_l2','favoritedCount','universeAvatarType')}; o[u]['votes']=vv.get(u)
        return o
    bs=[ids[i:i+50] for i in range(0,len(ids),50)]
    with ThreadPoolExecutor(3) as ex:
        for i,o in enumerate(ex.map(one,bs)):
            facts.update(o)
            if i%20==19: save('facts.json',facts); print(i+1,len(bs),flush=True)
    save('facts.json',facts); print('facts',len(facts))
if step=='deep':
    facts=load('facts.json',{}); deep=load('deep.json',{}); N=int(sys.argv[2])
    ids=[u for u,_ in sorted(facts.items(),key=lambda x:-(x[1]['playing'] or 0))[:N] if u not in deep]
    def one(u):
        r=get(f'https://badges.roblox.com/v1/universes/{u}/badges?limit=100&sortOrder=Asc') or {}
        p=get(f'https://apis.roblox.com/game-passes/v1/universes/{u}/game-passes?passView=Full&pageSize=100') or {}
        return u,{'badges':[(b['name'],(b.get('description') or '')[:160],b['enabled'],b['statistics']['pastDayAwardedCount'],b['statistics']['awardedCount'],b['statistics']['winRatePercentage'],b['created'][:10]) for b in r.get('data',[])],
          'passes':[(x['name'],x.get('price'),(x.get('displayDescription') or '')[:160]) for x in p.get('gamePasses',[]) if x.get('isForSale')]}
    with ThreadPoolExecutor(8) as ex:
        for i,(u,o) in enumerate(ex.map(one,ids)):
            deep[u]=o
            if i%100==99: save('deep.json',deep); print(i+1,len(ids),dict(gap),flush=True)
    save('deep.json',deep); print('deep',len(deep))
if step!='pack': sys.exit()

# --- numbers -------------------------------------------------------------------
import datetime as dt,statistics as st
f=load('facts.json',{}); now=dt.datetime.fromtimestamp(os.path.getmtime('facts.json'))
G=[]
for u,g in f.items():
    if not g or not g['votes']: continue
    n=sum(g['votes']); g['u']=u; g['n']=n; g['like']=100*g['votes'][0]/n if n else None
    g['age']=(now-dt.datetime.fromisoformat(g['created'][:19])).days; g['ccu']=g['playing'] or 0
    G.append(g)
act=[g for g in G if g['ccu']>=100 and g['n']>=300]
def q(v,p): v=sorted(v); return v[min(len(v)-1,int(len(v)*p))]
deep=load('deep.json',{})
new=[g for g in G if g['age']<=180 and g['ccu']>=20]; HOT=3000
base=sum(g['ccu']>=HOT for g in new)/len(new)
tot=sum(g['ccu'] for g in G)
def name(g):
    a,b=g['genre_l1'],g['genre_l2']; return (a+'/'+b) if b else a
# kinds
by=collections.defaultdict(list)
for g in G:
    if g['genre_l1']: by[name(g)].append(g)
P=(29,49,79,99,149,199,299,399,499,799,999,1499,1999)
def passes(v):
    d=[deep[g['u']]['passes'] for g in v if g['u'] in deep and deep[g['u']]['passes']]
    if len(d)<12: return None
    pr=[p[1] for x in d for p in x if p[1]]
    return dict(games=len(d),count=int(st.median(len(x) for x in d)),low=int(q(pr,.25)),mid=int(st.median(pr)),high=int(q(pr,.8)))
kinds=[]
for k,v in by.items():
    a=[g for g in v if g['ccu']>=100]
    if len(a)<20: continue
    n=[g for g in v if g['age']<=180 and g['ccu']>=20]; c=sum(g['ccu'] for g in v); likes=[g['like'] for g in a if g['n']>=200]
    hot=sum(g['ccu']>=HOT for g in n)
    top=max(g['ccu'] for g in v)
    kinds.append(dict(id=k,games=len(v),players=round(100*c/tot,1),fresh=round(100*sum(g['ccu'] for g in v if g['age']<=180)/c),top=round(100*top/c),rivals=len(n),hits=hot,chance=round((hot+4*base)/(len(n)+4)/base,2),like=round(st.median(likes)),best=round(q(likes,.9)),server=[int(q([g['maxPlayers'] for g in a if g['ccu']>=300] or [g['maxPlayers'] for g in a],p)) for p in(.25,.5,.75)],**({'passes':passes(v)} if passes(v) else {})))
kinds.sort(key=lambda x:-x['players'])
# funnel
F={'first purchase':r'\b(purchas|bought|buy|first (pet|seed|car|upgrade|sale))','secret':r'\bsecret|hidden|easter ?egg|\bfind\b|\bfound\b','win':r'\b(win|won|victory|winner)','finish':r'\b(complete|finish|beat|escape|ending|defeat)','level':r'\b(level|rebirth|prestige|rank)','friend':r'\b(friend|together|team ?up|met (the )?(dev|owner|creator))'}
JOINED=re.compile(r'\b(welcome|joined|first (time|join)|you played|thanks for playing|played the game|join(ed)? the game)\b',re.I)
fun=collections.defaultdict(list); mins=collections.defaultdict(list); nb=[]; used=0
for u,d in deep.items():
    b=[x for x in d['badges'] if x[2]]; nb.append(len(b))
    w=[x for x in b if JOINED.search(x[0]+' '+x[1]) and x[3]>=200]
    if not w: continue
    used+=1; top=max(x[3] for x in w)
    for x in b:
        if x in w: continue
        t=x[0]+' '+x[1]; s=min(1,x[3]/top)
        m=re.search(r'(\d+) ?(min|minutes|mins)\b',t,re.I); h=re.search(r'(\d+) ?(hours?|hrs?)\b',t,re.I)
        if m and re.search('play|spend|survive|time',t,re.I): mins[int(m[1])].append(s); continue
        if h: mins[int(h[1])*60].append(s); continue
        for k,r in F.items():
            if re.search(r,t,re.I): fun[k].append(s); break
funnel=dict(games=used,badges=int(st.median(nb)) if nb else 0,reach={k:[round(100*q(v,p)) for p in(.25,.5,.75)] for k,v in fun.items() if len(v)>=25},minutes=[[m,round(100*st.median(v)),len(v)] for m,v in sorted(mins.items()) if len(v)>=8])
N={ # id: (name, words)
'Simulation/Tycoon':('Tycoon',r'tycoons?'),'Simulation/Incremental Simulator':('Growing simulator',r'\+ ?1\b|incremental|clicker|simulatoren?\b|simulators?\b'),
'RPG/Action RPG':('Action role playing',r'action.?rpg|\brpgs?\b'),'Roleplay & Avatar Sim/Life':('Everyday life role play',r'role ?play|rollenspiele?|family (?:game|life)|familie'),
'Action/Battlegrounds & Fighting':('Battlegrounds and fighting',r'battlegrounds?|prügel\w*|fighting game|kampfspiele?'),'Survival':('Survival',r'survival|überleben\w*|survive'),
'RPG/Turn-based RPG':('Turn based role playing',r'turn.?based|rundenbasiert\w*'),'Survival/1 vs All':('One against all',r'(?:one|1|einer) (?:vs\.?|against|gegen) (?:all|alle)|killer|mörder'),
'Simulation':('Simulation',None),'Simulation/Vehicle Sim':('Driving and flying',r'driving|fahrspiele?|cars?\b|autos?\b|trucks?|lkw|flugzeuge?|pilots?|piloten?'),
'Sports & Racing/Sports':('Sports',r'football|soccer|fußball|basketball|volleyball|sports? game|sportspiele?|boxing|boxen'),'Survival/Escape':('Escape and horror',r'horror|escape|flucht|grusel\w*|scary'),
'Shooter/Deathmatch Shooter':('Shooter against players',r'shooters?|fps|deathmatch'),'Simulation/Physics Sim':('Physics toys',r'physics|physik|ragdolls?'),
'Obby & Platformer':('Obby',r'obby|obbies|parkour|hindernis\w*'),'Obby & Platformer/Tower Obby':('Tower climbing',r'tower (?:obby|climb)|turm(?:besteigung|klettern)'),
'Simulation/Sandbox':('Sandbox',r'sandbox'),'Party & Casual':('Party games',r'party ?(?:game|spiel)\w*'),'Adventure/Story':('Story',r'story|geschichte|cutscenes?'),
'Strategy/Tower Defense':('Tower defense',r'tower defen[sc]e|turmverteidigung'),'Action/Open World Action':('Open world action',r'open world|offene welt|gangster|cops?\b'),
'Adventure':('Adventure',r'adventures?|abenteuer'),'Party & Casual/Minigame':('Minigames',r'mini.?games?|minispiele?'),
'Roleplay & Avatar Sim/Dress Up':('Dressing up',r'dress(?:ing)? up|fashion|mode\b|outfits?|anziehen'),'Shopping/Avatar Shopping':('Avatar shopping',r'avatar shop\w*|catalog'),
'Party & Casual/Childhood Game':('Playground games',r'tag game|fangen|verstecken|hide and seek|hide.n.seek'),'Strategy/Board & Card Games':('Board and card games',r'board games?|brettspiele?|chess|schach|kartenspiele?|card games?'),
'Shooter/PvE Shooter':('Shooter against monsters',r'zombie shooter|pve'),'Adventure/Exploration':('Exploring',r'explor\w+|erkund\w+'),
'Roleplay & Avatar Sim/Animal Sim':('Living as an animal',r'(?:as|be|play|you are|you.re) (?:an? |the )?(?:animal|wolf|lion|cat|dog|ant|bird|shark|bee|mouse|bear)|(?:als|du bist|man ist|spielt) (?:ein\\w* )?(?:tier|wolf|löwe|katze|hund|ameise|vogel|hai|biene|maus|bär)'),
'Puzzle':('Puzzles',r'puzzles?|rätsel\w*'),'Party & Casual/Quiz':('Quiz',r'quiz|trivia|guess\w*|raten'),'Party & Casual/Coloring & Drawing':('Drawing',r'draw(?:ing)?\b|zeichnen|malen|paint'),
'Puzzle/Word':('Word games',r'word games?|wortspiele?|spelling'),'Action/Music & Rhythm':('Rhythm',r'rhythm\w*|rhythmus\w*'),'Simulation/Idle':('Idle',r'idle|afk'),
'Puzzle/Escape Room':('Escape rooms',r'escape rooms?'),'Sports & Racing/Racing':('Racing',r'rac(?:e|es|ing)\b|rennen|rennspiele?'),'Obby & Platformer/Runner':('Runner',r'runner'),
'Social':('Hanging out',r'hang ?out|abhängen|chillen'),'Roleplay & Avatar Sim/Pet Care':('Pet care',r'pet care|haustiere? (?:pflegen|aufziehen)|adopt'),
'Roleplay & Avatar Sim':('Role play',None)}
DOES={'fight':['Action/Battlegrounds & Fighting','RPG/Action RPG'],'destroy':['Simulation/Physics Sim','Simulation/Incremental Simulator'],'drive':['Simulation/Vehicle Sim'],'hangout':['Social'],
'chase':['Survival/1 vs All','Party & Casual/Childhood Game'],'stride':['Simulation/Incremental Simulator'],'act':['Roleplay & Avatar Sim/Life'],'defend':['Strategy/Tower Defense'],'build':['Simulation/Tycoon','Simulation/Sandbox'],
'sport':['Sports & Racing/Sports'],'climb':['Obby & Platformer','Obby & Platformer/Tower Obby'],'dress':['Roleplay & Avatar Sim/Dress Up'],'spot':['Survival'],'steal':['Simulation/Tycoon'],'hide':['Survival/Escape','Survival/1 vs All'],
'story':['Adventure/Story','Survival/Escape'],'survive':['Survival'],'fly':['Simulation/Vehicle Sim'],'explore':['Adventure/Exploration'],'solve':['Puzzle'],'fish':['Simulation','Simulation/Tycoon'],
'gather':['Simulation/Incremental Simulator','Simulation/Tycoon'],'launch':['Simulation/Tycoon'],'decorate':['Simulation/Sandbox'],'serve':['Simulation/Tycoon','Simulation'],'plant':['Simulation/Incremental Simulator','Simulation/Tycoon'],'guess':['Party & Casual/Quiz','Party & Casual/Minigame']}
out=[]
for k in kinds:
    if k['id'] in N:
        nm,w=N[k['id']]; k={**k,'name':nm,**({'words':w.replace('\\b','(?![\\p{L}])')} if w else {})}; out.append(k)
TR=[('handicap',r'one arm|no legs|only (?:your )?(?:arms|hands)|one bullet|one block|one line|one leg',r'only one (?:arm|leg|bullet|hand)|one (?:arm|leg|bullet|line)|no legs|nur (?:ein\w*|mit) (?:arm|bein|hand|händen|kugel|schuss|strich)|ohne beine',"a body or a tool that lacks something (one arm, no legs, a single bullet)"),
('physics',r'ragdoll|realistic|physics|crash|soft.?body|destruct',r'ragdolls?|physics|physik|crash\w*|destruct\w*|zerstör\w*',"physics that visibly breaks, bends and tumbles"),
('close',r'skinwalker|not (your|my|auntie|mom)|imposter|doppel|anomal|don.t trust|acting (different|strange)|something.s wrong',r'skinwalker|imposter|doppelgänger|anomal\w*|something is wrong|stimmt (?:et)?was nicht|verhält sich',"somebody or something familiar that is not right"),
('naughty',r'\b(prank|chaos|worst|naught|troll|annoy|get kicked|caught)\w*',r'prank\w*|streich\w*|chaos|naughty|frech\w*|nerv\w*|ärger\w*|caught|erwischt',"being naughty under the eyes of somebody who must not see it"),
('far',r'\b(throw|snipe|launch|shoot|pull|kick|chop|smash|punch|hit) (a|an|for|the|to)\b',r'throw|snipe|launch|kick|chop|werf\w*|wirf\w*|schieß\w*|schleuder\w*|tret\w*|hack\w*',"one strong gesture somebody does over and over (throw, snipe, pull) whose result one keeps"),
('chapters',r'chapter',r'chapters?|kapitel\w*',"a story in short chapters"),
('nights',r'\b(night|day) ?(\d|by)|\bnights\b|survive .{0,20}nights?',r'nights?|nächte?|nacht',"getting through nights that get harder"),
('plus-one',r'\+ ?1\b',r'\+ ?1',"plus one of something with every step or click"),
('steal',r'\bsteal|\brob\b|thief|heist',r'steal\w*|stehl\w*|klau\w*|rob\b|thief|dieb\w*|heist',"stealing from each other or from houses"),
('roll',r'\broll\b|\brng\b',r'roll(?:s|ing)?\b|rng|würfel\w*|auras?',"rolling for something rare")]
tr=[]
for i,r,w,says in TR:
    rr=re.compile(r,re.I); n=[g for g in new if rr.search(g['name']+' '+(g['description'] or ''))]; h=sum(g['ccu']>=HOT for g in n); c=round((h+4*base)/(len(n)+4)/base,2); l=round(st.median([g['like'] for g in n if g['ccu']>=HOT]))
    tone='This does well right now' if c>=1.15 else 'Many do this already, so it needs a reason of its own' if c<=.92 else 'This is neither hot nor worn out'
    tr.append(dict(id=i,words=w.replace('\\b','(?![\\p{L}])'),says=f"{says[0].upper()+says[1:]}: {tone}. {len(n)} new games have it, {h} became hits, {c} times the usual chance"+(", few cases" if len(n)<60 else "")+f", hits liked by {l} of 100",games=len(n),chance=c))
young=round(100*sum(g['ccu'] for g in G if g['age']<=180)/tot)
def tl(g): return len(re.sub(r'[^\w\s+!]|\[.*?\]','',g['name']).strip())
def rate(v): return sum(g['ccu']>=HOT for g in v)/len(v)/base
sh=rate([g for g in new if tl(g)<=20]); lo=rate([g for g in new if tl(g)>20])
allp=[x for g in G if g['u'] in deep for x in [deep[g['u']]['passes']] if x]; pr=[p[1] for x in allp for p in x if p[1]]
names={'first purchase':'buying','secret':'a secret or find','win':'winning','finish':'finishing or beating something','level':'a level or a rebirth','friend':'being with friends'}
m=dict(checked=str(now.date()),note=f"Public numbers of Roblox (search, charts, votes, badges, passes) for games found with {len(W)} search words and the charts on that day. The first measurement was made in the holidays, with more players than usual. Only sums and shares are stored, no names. Games nobody finds are missing, so chances are too high for all kinds alike. Connections, not causes.",
games=len(G),playing=tot,hit=HOT,kinds=out,does=DOES,trends=tr,
general=[dict(**{'for':['concept']},says=f"{young}% of all play happens in games younger than half a year. A big old game of the same kind is no reason against an idea, a copy of it is"),
dict(**{'for':['concept','critic']},says=f"No single feature makes a game liked. Whether {len(act)} played games have pets, trading, codes, rebirth, events or bosses moves the votes by 3 points of 100 at most within their kind. What one does and how it feels decides, extras come after it"),
dict(**{'for':['concept']},says=f"New games with a name of at most 20 letters became hits {sh/lo:.1f} times as often as longer ones"),
dict(**{'for':['lead','concept']},says="Of the played games between 6 and 100 people a server none is liked clearly better for its size. Take the size at which people meet all the time on this map"),
dict(**{'for':['critic']},says="In the middle Roblox game one visit lasts ten minutes and one in ten newcomers comes back the next day. Judge what somebody has seen and done by then")],
reach=dict(games=funnel['games'],badges=funnel['badges'],of={names[k]:v for k,v in funnel['reach'].items()},minutes=[[a,b] for a,b,_ in funnel['minutes'] if a in(5,10,15,20,30,60)]),
passes=dict(games=len(allp),count=int(st.median(len(x) for x in allp)),low=int(q(pr,.25)),mid=int(st.median(pr)),high=int(q(pr,.8))))
json.dump(m,open(HERE/'research/market.json','w'),indent=2,ensure_ascii=False)
for t in tr: print(t['says'])
print(sh,lo,young,m['reach'],m['passes']); print([ (k['name'],k.get('passes')) for k in out if k.get('passes')])
