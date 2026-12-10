from playwright.sync_api import sync_playwright, expect
with sync_playwright() as api:
    browser=api.chromium.launch(executable_path="/usr/bin/chromium")
    page=browser.new_page()
    def configure(route):
        response=route.fetch()
        body=response.text()+"""
site.name = 'CLIENT DEMO';
site.menuUrl = 'https://example.com/menu';
site.contacts = {whatsapp:'77001234567',instagram:'https://www.instagram.com/example',maps:'https://2gis.kz/almaty'};
site.theme.accent = '#234532';
"""
        route.fulfill(response=response,body=body)
    page.route("**/src/config/site.js*", configure)
    page.goto("http://localhost:5173")
    expect(page.locator(".brand")).to_have_text("CLIENT DEMO")
    assert page.locator(".contacts a").count()==3
    assert page.locator(".contacts a").first.get_attribute("href").startswith("https://wa.me/77001234567?text=")
    assert page.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--accent')").strip()=="#234532"
    page.locator("[data-action=qr]").click()
    expect(page.locator("#qr-image svg")).to_be_visible()
    page.locator("#qr-image").screenshot(path="test-results/qr.png")
    href=page.locator("#qr-download").get_attribute("href")
    assert "svg" in href and len(href)>1000
    with page.expect_download() as download:
        page.locator("#qr-download").click()
    download.value.save_as("test-results/menu-qr.svg")
    page.emulate_media(media="print")
    assert page.locator("#qr-image").is_visible()
    print("PASS: config brand/theme, configured social URLs and encoded booking message, QR SVG generation/download/print")
    browser.close()
