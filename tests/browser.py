from playwright.sync_api import sync_playwright
from pathlib import Path
import json,os
url=os.getenv("WARMRELAY_TEST_URL","http://127.0.0.1:4173")
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH") or None,args=["--no-sandbox"])
    page=browser.new_page(viewport={"width":1440,"height":900})
    errors=[]
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(url)
    page.get_by_role("heading",name="Winter operations").wait_for()
    if os.getenv("WARMRELAY_EXPECT_AWS_LOCAL")=="1":
        page.get_by_text("AWS local · DynamoDB",exact=True).wait_for()
        assert page.request.get(url+"/health").json()["cloud"] is False
    prefix=os.getenv("WARMRELAY_SCREENSHOT_PREFIX","/tmp/warmrelay")
    page.screenshot(path=prefix+"-desktop.png",full_page=True)
    page.get_by_role("link",name="Allocation",exact=True).click()
    page.get_by_role("button",name="Generate plan").click()
    page.get_by_text("5/5",exact=True).wait_for()
    page.screenshot(path=prefix+"-allocation.png",full_page=True)
    page.get_by_role("button",name="Reserve",exact=True).first.click()
    page.get_by_text("Reservation confirmed for 30 minutes").wait_for()
    page.get_by_role("link",name="Referrals",exact=True).click()
    page.get_by_role("button",name="Check in").click()
    page.get_by_text("Referral updated").wait_for()
    page.get_by_role("button",name="Complete").click()
    page.get_by_text("completed",exact=True).wait_for()
    page.get_by_role("link",name="Requests",exact=True).click()
    page.get_by_role("button",name="New request").click()
    page.get_by_label("Anonymous group label").fill("Browser test group")
    page.get_by_role("button",name="Save",exact=True).click()
    page.get_by_text("Browser test group",exact=True).wait_for()
    page.get_by_role("link",name="Benchmark lab").click()
    page.get_by_role("button",name="20 groups").click()
    page.get_by_text("WarmRelay",exact=True).last.wait_for()
    page.set_viewport_size({"width":390,"height":844})
    page.get_by_role("link",name="Overview",exact=True).click()
    page.get_by_role("heading",name="Winter operations").wait_for()
    page.screenshot(path=prefix+"-mobile.png",full_page=True)
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), "mobile horizontal overflow"
    assert not errors, errors
    print("PASS browser: overview, allocation, reservation, check-in, completion, intake, benchmark, mobile layout")
    browser.close()
