from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import json

with sync_playwright() as api:
    browser = api.chromium.launch(executable_path="/usr/bin/chromium")
    context = browser.new_context(viewport={"width":390,"height":844},has_touch=True,is_mobile=True,permissions=["clipboard-read","clipboard-write"])
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("response", lambda response: errors.append(str(response.status)+" "+response.url) if response.status >= 400 else None)
    page.goto("http://localhost:5173")
    expect(page.locator(".dish")).to_have_count(21)
    expect(page.locator("[data-page=offers]")).to_have_count(0)
    expect(page.locator(".contacts button:disabled")).to_have_count(3)
    page.locator("#search").fill("№01")
    expect(page.locator(".dish")).to_have_count(1)
    page.locator("#search").fill("Демонстрационный состав")
    expect(page.locator(".dish")).to_have_count(21)
    page.locator("#search").fill("zzzzzz")
    expect(page.locator("#results .empty")).to_be_visible()
    page.locator("#search").fill("")
    page.locator("[data-add=item-01]").tap()
    expect(page.locator("#count")).to_have_text("1")
    page.locator("[data-dish=item-01]").tap()
    expect(page.locator("dialog")).to_be_visible()
    expect(page.locator("dialog")).to_contain_text("Уточните")
    page.keyboard.press("Escape")
    expect(page.locator("[data-dish=item-01]")).to_be_focused()
    page.locator("[data-action=cart]").tap()
    page.locator("[data-delta='1']").tap()
    expect(page.locator("#count")).to_have_text("2")
    expect(page.locator(".cart-total")).to_contain_text("4 800")
    page.locator("[data-action=copy]").tap()
    assert "Блюдо №01 × 2" in page.evaluate("navigator.clipboard.readText()")
    page.keyboard.press("Escape")
    page.reload()
    expect(page.locator("#count")).to_have_text("2")
    page.locator("[data-action=cart]").tap()
    page.locator("[data-delta='-1']").tap()
    page.locator("[data-delta='-1']").tap()
    expect(page.locator("#count")).to_have_text("0")
    expect(page.locator("dialog")).to_contain_text("Ваш выбор пока пуст")
    page.keyboard.press("Escape")
    page.locator("#language").select_option("en")
    expect(page.locator("h1")).to_have_text("Menu")
    page.locator("#language").select_option("kz")
    expect(page.locator("h1")).to_have_text("Мәзір")
    page.locator("#language").select_option("ru")
    page.locator("[data-type=bar]").tap()
    expect(page.locator(".dish")).to_have_count(18)
    page.locator("[data-type=food]").tap()
    page.locator("#categories [data-category=pasta]").tap()
    expect(page.locator("#categories [data-category=pasta]")).to_have_attribute("aria-current","true",timeout=5000)
    for width in (320,360,390,430,768,1440):
        page.set_viewport_size({"width":width,"height":900})
        for mode in ("list","grid"):
            page.locator("[data-mode="+mode+"]").click()
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (width,mode)
    page.set_viewport_size({"width":390,"height":844})
    page.locator("[data-mode=list]").click()
    page.screenshot(path="test-results/mobile.png",full_page=True)
    page.locator(".pages [data-page=about]").click()
    expect(page.locator(".info")).to_contain_text("Демонстрационный")
    page.locator(".pages [data-page=location]").click()
    expect(page.locator(".info")).to_contain_text("Адрес появится")
    page.locator("[data-action=qr]").click()
    expect(page.locator("dialog")).to_contain_text("Обсудим с вами адрес меню")
    page.keyboard.press("Escape")
    page.locator("[data-page=menu]").click()
    # The ambient layer must stay aligned throughout its animation and scrolling.
    for width, height in ((320,700),(390,844),(430,900),(844,390),(1440,900)):
        page.set_viewport_size({"width":width,"height":height})
        for time in (0,9000,18000):
            state = page.evaluate("""time => {
                const rays = document.querySelector('.light-rays');
                const animation = rays.getAnimations()[0];
                animation.pause();
                animation.currentTime = time;
                const rect = rays.getBoundingClientRect();
                return {left:rect.left, right:rect.right, width:innerWidth,
                    pageWidth:document.documentElement.scrollWidth,
                    transform:getComputedStyle(rays).transform};
            }""", time)
            assert state["left"] == 0 and state["right"] == state["width"], state
            assert state["pageWidth"] <= state["width"], state
            assert state["transform"] == "none", state
        page.evaluate("scrollTo({top:1000,behavior:'instant'})")
        assert page.evaluate("getComputedStyle(document.body,'::before').position") == "fixed"
        page.evaluate("scrollTo({top:0,behavior:'instant'})")
    page.emulate_media(reduced_motion="reduce")
    assert page.locator(".light-rays").evaluate("(el)=>getComputedStyle(el).display") == "none"
    # Old and malformed saved data must not break the menu.
    page.evaluate("""() => localStorage.setItem('qr-menu-demo:selection', JSON.stringify({'removed':2,'item-01':3,'item-02':-1,'item-03':999}))""")
    page.reload()
    expect(page.locator("#count")).to_have_text("102")
    assert not errors, errors
    print("PASS: search, types, categories/scroll spy, list/grid, detail/focus, quantities/totals, clipboard, reload, RU/KZ/EN, contacts, info, QR unset, reduced motion, stale selection; 320–1440 widths; no resource/page errors")
    browser.close()
