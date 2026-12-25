/**
 * Backend synchronizacji dla todo.html — przechowuje jeden plik JSON
 * na Dysku Google i nadpisuje go przy każdym zapisie.
 *
 * WDROŻENIE ( jednorazowo, ok. 2 minuty ):
 * 1. Wejdź na https://script.google.com i utwórz nowy projekt.
 * 2. Usuń domyślną funkcję myFunction, wklej cały ten kod i zapisz (Ctrl+S).
 * 3. Wdrożenie -> Nowe wdrożenie -> Typ: Aplikacja internetowa:
 *      - Wykonaj jako:        Ja
 *      - Kto ma dostęp:       Każdy (nawet niezalogowani)
 * 4. Zatwierdź uprawnienia i skopiuj adres URL kończący się na /exec.
 * 5. Wklej ten adres w todo.html -> Ustawienia -> Synchronizacja z Dyskiem Google
 *    -> „URL webhooka (Apps Script)”.
 *
 * Plik „kalendarz-zadan.json” zostanie utworzony automatycznie na Twoim Dysku
 * przy pierwszym pobraniu lub zapisie.
 *
 * UWAGA: aplikacja todo.html zapisuje do tego pliku zaszyfrowany zasobnik
 * (AES-256-GCM, klucz z PIN-u). Skrypt po stronie Apps Script nie musi znać
 * PIN-u ani rozumieć treści — po prostu zapisuje i zwraca plik.
 */

const FILE_NAME = 'kalendarz-zadan.json';

function getTaskFile_() {
  const files = DriveApp.getFilesByName(FILE_NAME);
  if (files.hasNext()) return files.next();
  return DriveApp.createFile(FILE_NAME, '{}', MimeType.PLAIN_TEXT);
}

function jsonOutput_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// GET  -> zwraca aktualną zawartość pliku JSON (todo.html pobiera zadania)
function doGet(e) {
  try {
    const content = getTaskFile_().getBlob().getDataAsString() || '{}';
    JSON.parse(content); // walidacja, żeby nie zwrócić uszkodzonego pliku
    return ContentService.createTextOutput(content)
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return jsonOutput_({ error: String(err) });
  }
}

// POST -> nadpisuje plik przesłanym JSON-em (todo.html zapisuje zadania)
function doPost(e) {
  try {
    const body = e && e.postData ? e.postData.contents : '';
    const parsed = JSON.parse(body || '{}');
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('Oczekiwano obiektu JSON z datami jako kluczami.');
    }
    getTaskFile_().setContent(JSON.stringify(parsed, null, 2));
    return jsonOutput_({ ok: true });
  } catch (err) {
    return jsonOutput_({ ok: false, error: String(err) });
  }
}
