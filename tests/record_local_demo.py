"""Record real app actions and evidence from the verified local AWS stack."""
from pathlib import Path
from html import escape
import json, time, subprocess, os
from playwright.sync_api import sync_playwright
out=Path("evidence");out.mkdir(exist_ok=True)
url=os.environ.get("WARMRELAY_TEST_URL","http://127.0.0.1:4173")
assert url.startswith("http://127.0.0.1:")
proof=json.loads((out/"sam-database-proof.json").read_text())
assert proof["passed"] and proof["cloudDeployment"] is False
captions=[]
def stamp(t):
    ms=round(t*1000);h,ms=divmod(ms,3600000);m,ms=divmod(ms,60000);s,ms=divmod(ms,1000)
    return f"{h:02}:{m:02}:{s:02},{ms:03}"
with sync_playwright() as p:
    browser=p.chromium.launch(args=["--no-sandbox"])
    ctx=browser.new_context(viewport={"width":1440,"height":900},record_video_dir=str(out/"video"),record_video_size={"width":1440,"height":900})
    page=ctx.new_page()
    ts=time.monotonic()
    def say(text,seconds):
        a=time.monotonic()-ts
        page.wait_for_timeout(seconds*1000)
        captions.append((a,time.monotonic()-ts,text))
    page.goto(url)
    page.get_by_text("AWS local · DynamoDB",exact=True).wait_for()
    page.get_by_role("heading",name="Winter operations").wait_for()
    say("WarmRelay | Team First_Build\nCoordinate winter accommodation with accurate, accessible capacity. All data are synthetic.",9)
    page.get_by_role("link",name="Benchmark lab").click()
    page.get_by_role("button",name="Current workspace").click()
    page.get_by_text("Nearest eligible",exact=True).wait_for()
    say("Nearest-first can use scarce accessible beds incorrectly.\nIn this constructed 5-person case, nearest-first places 3; WarmRelay and scarcity-aware greedy place 5.",12)
    page.get_by_role("link",name="Allocation",exact=True).click()
    page.get_by_role("button",name="Generate plan").click()
    page.get_by_text("5/5",exact=True).wait_for()
    say("Group-aware optimization preserves accessibility, eligibility and whole-group placement.\nRecommendations do not reserve accommodation; an operator confirms them.",10)
    page.get_by_role("button",name="Reserve",exact=True).first.click()
    page.get_by_text("Reservation confirmed for 30 minutes").wait_for()
    say("A reservation holds capacity atomically for 30 minutes.\nThe same conditional DynamoDB write prevents two competing reservations from claiming the same beds.",8)
    page.get_by_role("link",name="Referrals",exact=True).click()
    page.get_by_role("button",name="Check in").click()
    page.get_by_text("Referral updated").wait_for()
    say("Check-in transfers held beds to occupied capacity.\nCompletion or cancellation releases capacity while preserving the audit trail.",7)
    page.get_by_role("button",name="Complete").click()
    page.get_by_text("completed",exact=True).wait_for()
    say("A completed referral is visible, and the beds become available again.",5)
    page.get_by_role("link",name="Requests",exact=True).click()
    page.get_by_role("button",name="New request").click()
    page.get_by_label("Anonymous group label").fill("New winter group")
    say("Intake asks for an anonymous group label, size, accessibility and eligibility.\nNo real identities or medical data are collected.",6)
    page.get_by_role("button",name="Save",exact=True).click()
    page.get_by_text("New winter group",exact=True).wait_for()
    page.get_by_role("link",name="Shelters",exact=True).click()
    say("Operators manage facility status and available capacity; stale or closed facilities are not proposed.",7)
    health=page.request.get(url+"/health").json()
    assert health["tableStatus"]=="ACTIVE" and health["cloud"] is False
    # In the recording, distinguish evidence from the actual application interface.
    evidence=escape(json.dumps({"liveLocalHealth":health,"verifiedSamWrite":proof},indent=2))
    page.set_content("""<html><body style="margin:0;background:#f3f6f8;color:#173248;font:21px system-ui;padding:60px"><h1 style="font-size:38px">Verified local AWS tooling</h1><p>AWS SDK → DynamoDB Local · AWS SAM CLI → local Lambda runtime</p><pre style="font:19px monospace;background:#fff;padding:27px;border:1px solid #dbe4e9;border-radius:12px">"""+evidence+"""</pre><p>Actual health response and CI-verified SAM event persisted to this local database. No live cloud deployment; demonstration roles are simulated.</p></body></html>""")
    say("Actual AWS SAM CLI executed our Lambda handler and created a request in DynamoDB Local.\nThe HTTP application uses the same AWS SDK storage adapter. No personal AWS account or credits required.",13)
    page.goto(url)
    page.get_by_role("heading",name="Winter operations").wait_for()
    say("WarmRelay is a functional, local AWS prototype.\nNext: live cloud deployment when account verification allows it. Thank you.",8)
    video=page.video
    ctx.close()
    raw=Path(video.path())
    browser.close()
srt=out/"walkthrough.srt"
with srt.open("w") as f:
    for i,(a,b,t) in enumerate(captions,1):f.write(f"{i}\n{stamp(a)} --> {stamp(b)}\n{t}\n\n")
dest=out/"WarmRelay_Local_AWS_Demo.mp4"
subprocess.run(["ffmpeg","-y","-i",str(raw),"-vf",f"pad=1440:1000:0:0:black,subtitles={srt}:force_style='Alignment=2,MarginV=15,FontSize=17,Outline=0,Shadow=0,PrimaryColour=&H00FFFFFF'","-c:v","libx264","-preset","fast","-crf","23","-pix_fmt","yuv420p","-movflags","+faststart",str(dest)],check=True)
duration=float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",str(dest)],text=True).strip())
assert 15<duration<180,duration
print(f"Verified captioned demo recording: {duration:.1f} seconds; {dest}")
