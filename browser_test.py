"""Offline Chrome smoke test using fictional text and isolated browser contexts."""
from pathlib import Path
from playwright.sync_api import sync_playwright


def check(browser, width):
    page = browser.new_page(viewport={'width': width, 'height': 820}, offline=True)
    page.set_default_timeout(3500)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(Path(__file__).with_name('index.html').resolve().as_uri())
    message = page.locator('#message')
    quote = page.get_by_label('Quote', exact=True)
    author = page.get_by_label('Author')
    page.click('#btn-show-list')
    assert page.is_visible('#empty')
    page.click('#btn-show-add')
    quote.fill('   ')
    quote.press('Control+Enter')
    assert quote.get_attribute('aria-invalid') == 'true'
    assert page.evaluate('localStorage.getItem("quotes")') is None

    # Existing records from the earlier app must survive a failed save and retry.
    page.evaluate("""() => {
        localStorage.quotes = JSON.stringify([{author:'Demo', text:'A ticket stub carries a tiny sketch.'}]);
        window.save = Storage.prototype.setItem;
        Storage.prototype.setItem = () => { throw new Error('quota'); };
    }""")
    draft = 'A small <b>pencil</b>\n' + 'line' * 28
    quote.fill(draft)
    author.fill('   ')
    page.click('#btn-save')
    assert 'could not be saved' in message.text_content()
    assert quote.input_value() == draft
    page.click('#btn-show-list')
    assert page.locator('li').count() == 1
    page.click('#btn-show-add')
    page.evaluate('() => { Storage.prototype.setItem = window.save; }')
    quote.press('Control+Enter')
    assert quote.input_value() == ''
    page.reload()
    page.click('#btn-show-list')
    assert page.locator('li').count() == 2
    assert page.locator('blockquote').last.text_content() == draft
    assert page.locator('li b').count() == 0
    assert 'Unknown' in page.locator('li').last.text_content()
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    page.evaluate("""Object.defineProperty(navigator, 'clipboard', {
        value: {writeText: async () => {throw Error('unavailable')}}
    })""")
    page.get_by_role('button', name='Copy quote 2').click()
    assert 'manually' in message.text_content()
    page.once('dialog', lambda dialog: dialog.accept('Revised line'))
    page.get_by_role('button', name='Edit quote 2').click()
    assert page.locator('blockquote').last.text_content() == 'Revised line'
    page.evaluate("""localStorage.quotes = JSON.stringify([{author:'Demo',text:'Newer record'}])""")
    page.once('dialog', lambda dialog: dialog.accept())
    page.get_by_role('button', name='Delete quote 1').click()
    assert 'another tab' in message.text_content()
    assert page.locator('blockquote').text_content() == 'Newer record'
    page.once('dialog', lambda dialog: dialog.accept())
    page.click('#btn-delete-all')
    assert page.is_visible('#empty')
    page.evaluate("localStorage.quotes = 'malformed'")
    page.click('#btn-show-add')
    quote.fill('Do not overwrite the old list')
    page.click('#btn-save')
    assert 'Cannot read' in message.text_content()
    assert page.evaluate('localStorage.quotes') == 'malformed'
    assert not errors, errors
    page.close()


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel='chrome')
        for width in (320, 390, 1280):
            check(browser, width)
            print(f'{width}px passed')
        browser.close()
