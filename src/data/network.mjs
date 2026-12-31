import { action, choice, info, menu, multi, page } from './dsl.mjs';

const offOn = '*Aus ; Ein', enable = '*Aktivieren ; Deaktiv.', disable = '*Deaktiv. ; Aktivieren';
const addDevice = action('Gerät für Verbindung hinzufügen', 'Startet die Kopplung Schritt für Schritt.');
const forget = action('Verbindungsinformationen löschen', 'Entfernt die gespeicherte Verbindung.', { tags: 'verbindung entfernen, entkoppeln' });
const greyDevice = 'Abgeblendet, bis ein Gerät verbunden wurde.';

const phone = menu('{smartphone} M. Smartphone verb.(Tablet)', [
  addDevice,
  menu('Gerät bearbeiten/löschen', [action('Geräte-Kurzname ändern', 'Eigenen Namen vergeben.'), forget], 'Gekoppelte Smartphones verwalten.', { note: greyDevice }),
  menu('Nach Aufn. z. Smartphone senden', [
    choice('Automatisch senden', disable, 'Überträgt jedes Foto sofort nach der Aufnahme.'),
    choice('Größe zum Senden', '*Reduziert = Kleinere, schnell übertragene Bilder. ; ~Originalgröße|Original size', 'Größe der übertragenen Bilder.'),
  ], 'Bilder automatisch aufs Smartphone schicken.', { tags: 'automatisch übertragen' }),
], 'Koppelt die Kamera mit der App Camera Connect auf Handy oder Tablet.', { man: '7_0030', tags: 'handy verbinden, handy, iphone, android, app, camera connect, tablet, bluetooth koppeln, fernsteuerung handy, bilder aufs handy' });
const remote = menu('{remote-ctrl} Mit drahtlos.Fernbed.verbind.', [addDevice, { ...forget, note: greyDevice }], 'Koppelt eine separat erhältliche Canon-Bluetooth-Fernbedienung.', { man: '7_0040', tags: 'fernauslöser, br-e1, bluetooth fernbedienung' });
const utility = menu('{computer} Mit EOS Utility verbinden', [
  addDevice,
  menu('Gerät bearbeiten/löschen', [action('Geräte-Kurzname ändern', 'Eigenen Namen vergeben.'), forget], 'Gekoppelte Computer verwalten.', { note: greyDevice }),
  action('Bildauswahl/übertr.', 'Bilder auswählen und zum Computer schicken.'),
  menu('Direktübertragung', [
    choice('RAW+JPEG-Übertrag.', '*Nur JPEG ; Nur RAW ; ~RAW+JPEG|RAW+JPEG', 'Was bei RAW+JPEG übertragen wird.'),
    choice('RAW+HEIF-Übertrag.', '*Nur HEIF ; Nur RAW ; ~RAW+HEIF|RAW+HEIF', 'Was bei RAW+HEIF übertragen wird.'),
  ], 'Welche Dateien zum Computer gehen.'),
], 'Verbindet die Kamera per WLAN mit EOS Utility am Computer.', { man: '7_0050', tags: 'pc verbinden, computer, tethering, eos utility, mac, laptop' });
const imageCanon = menu('{wifi-web-cloud} Hochladen zu image.canon', [
  menu('Automatisch senden', [
    choice('Automatisch senden', 'Deaktiv. ; *Aktivieren', 'Lädt Bilder selbstständig hoch.'),
    multi('^Zeitpunkt|Timing', '*Bei Akkuladung (hohe Leistung) ; *Wenn Kamera eingeschaltet ist', 'Wann automatisch hochgeladen wird.', { via: 'direct' }),
  ], 'Automatischer Versand in die Cloud.'),
  choice('Movie(s) z. Vers.', '*~Keins|None', 'Welche Movies hochgeladen werden.', { partial: true }),
  choice('Foto(s) z. Versend.', '*~Alle|All', 'Welche Fotos hochgeladen werden.', { partial: true }),
  action('Netzw. wechs.', 'Anderes WLAN für den Upload wählen.'),
  action('Einst.Kamera-Internetverb.löschen', 'Entfernt die Verknüpfung mit image.canon.'),
], 'Lädt Bilder in Canons Cloud-Dienst image.canon hoch.', { man: '7_0060', note: 'Beim ersten Öffnen erscheint ein Assistent, der die Kamera über die image.canon-App mit dem eigenen Konto verknüpft. Danach zeigt das Menü diese Punkte.', tags: 'cloud, image.canon, canon id, backup, hochladen' });
const rawJpeg = choice('Aufnahme RAW+JPEG', '*Nur JPEG ; Nur RAW ; ~RAW+JPEG|RAW+JPEG', 'Was bei RAW+JPEG gesendet wird.');
const rawHeif = choice('Aufnahme RAW+HEIF', '*Nur HEIF ; Nur RAW ; ~RAW+HEIF|RAW+HEIF', 'Was bei RAW+HEIF gesendet wird.');
const ftp = menu('{ftp-server} Bilder zum FTP-Server übertr.', [
  addDevice,
  menu('Gerät bearbeiten/löschen', [
    action('Geräte-Kurzname ändern', 'Eigenen Namen vergeben.'),
    menu('FTP-Server', [
      choice('Verzeichnisstruktur', '*Standard ; Kamera', 'Ordner auf dem Server wie eingestellt oder wie auf der Kamera.'),
      choice('Gleiche Datei ü.schr.', 'Aktivieren ; *Deaktiv.', 'Ersetzt vorhandene Dateien gleichen Namens.'),
      choice('Zielserver vertrauen', 'Aktivieren ; *Deaktiv.', 'Verbindet sich auch, wenn das Stammzertifikat das Vertrauen nicht bestätigt. Dann selbst für Sicherheit sorgen.'),
    ], 'Verhalten auf dem Server.'),
    forget,
  ], 'Gespeicherte Server verwalten.', { note: greyDevice }),
  action('Bildauswahl/übertr.', 'Bilder auswählen und zum Server schicken.'),
  menu('FTP-Übertragungseinstellungen', [
    choice('Autom. Übertragung', disable, 'Sendet jedes Foto sofort nach der Aufnahme. Movies werden nicht automatisch gesendet.'),
    menu('Zu übertrag. Bilder', [
      choice('Separate JPEGs', '*Klein. JPEG ; Größ. JPEG', 'Welches JPEG gesendet wird, wenn beide Karten verschiedene Größen speichern.'),
      choice('Separate HEIFs', '*HEIF kleiner ; HEIF größer', 'Welches HEIF gesendet wird, wenn beide Karten verschiedene Größen speichern.'),
      rawJpeg, rawHeif,
    ], 'Welche Dateien gesendet werden.'),
    choice('Übertragen mit SET', disable, 'Sendet das angezeigte Bild mit der Taste SET.'),
    menu('Stammzertifikat', [action('Stammzertifikat v. Karte laden', 'Zertifikat für FTPS importieren.'), action('Stammzertifikat-Details anz.', 'Zeigt das geladene Zertifikat.', { note: 'Nur mit geladenem Zertifikat.' }), action('Stammzertifikat löschen', 'Entfernt das Zertifikat.', { note: 'Nur mit geladenem Zertifikat.' })], 'Zertifikat für verschlüsselte Verbindungen.'),
    choice('Energiesparmodus', 'Aktivieren ; *Deaktiv.', 'Trennt die Verbindung bei Untätigkeit.'),
    choice('Bilder schützen', disable, 'Schützt übertragene Bilder automatisch vor dem Löschen.'),
  ], 'Was wann gesendet wird.'),
], 'Sendet Bilder direkt an einen FTP-Server, zum Beispiel eine Redaktion oder das eigene NAS.', { man: '7_0070', tags: 'ftp, ftps, sftp, nas, server' });
const advanced = menu('Erweiterte Verbindung', [
  action('M. Smartphone verb.(Tablet)', 'Direkte WLAN-Verbindung, um die Kamera mit der App Camera Connect zu steuern.'),
  menu('Camera Control API', [
    menu('Verbinden', [action('Mit Assistenten hinzufügen', 'Geführte Einrichtung.'), action('Manuell hinzufügen', 'Netzwerkdaten selbst eingeben.')], 'Verbindung für die API anlegen.'),
    action('Verbindungen prüfen/bearbeiten', 'Gespeicherte Verbindungen ändern.', { note: 'Abgeblendet, bis eine Verbindung besteht.' }),
    menu('Nutzerauthent.', [choice('Nutzerauthent.', 'Deaktiv. ; *Aktivieren', 'Fragt Benutzername und Kennwort ab.'), action('Konto bearbeiten', 'Benutzername und Kennwort festlegen.')], 'Zugriffsschutz der API.'),
    choice('Auto Verbindung', disable, 'Verbindet sich beim Einschalten selbst.', { note: 'Abgeblendet, bis eine Verbindung besteht.' }),
    info('Portnummer (HTTP)', 'Netzwerkport für unverschlüsselten Zugriff.'),
    info('Portnummer (HTTPS)', 'Netzwerkport für verschlüsselten Zugriff.'),
    choice('HTTPS', enable, 'Verschlüsselt die Verbindung.'),
  ], 'Schnittstelle für eigene Programme, die die Kamera über das Netzwerk steuern.', { tags: 'ccapi, api, programmieren' }),
], 'Verbindungen für besondere Fälle: Smartphone direkt per WLAN und die Programmierschnittstelle CCAPI.', { man: '7_0080', tags: 'ccapi, api, heimnetz' });

const usbStream = action('{computer} USB (UVC/UAC)-Streaming', 'Macht die Kamera per USB zur Webcam für Videokonferenz oder Livestream.', { man: '7_0090', tags: 'webcam, zoom, teams, obs, streaming, uvc' });
const hdmiStream = action('{computer} HDMI-Streaming', 'Gibt das Kamerabild über HDMI für einen Livestream aus.', { man: '7_0100', tags: 'capture card, obs, livestream' });

const airplane = choice('Flugzeugmodus', offOn, 'Schaltet WLAN und Bluetooth gemeinsam ab.', { man: '7_0110', tags: 'flugmodus, funk aus, airplane mode, akku sparen' });
const wifi = menu('WLAN-Einstellungen', [
  choice('WLAN', enable, 'Schaltet WLAN ein oder aus.', { tags: 'wifi ausschalten, wlan ausschalten', main: true }),
  choice('WLAN-Freq. band', '*~2,4 GHz|2.4 GHz ; ~5 GHz|5 GHz = Nur, wenn die Gegenstelle dieses Band kann.', 'Funkband für den Zugangspunkt der Kamera.'),
  menu('802.1X-Authentifizierung', [action('Einrichtungsassistent', 'Geführte Einrichtung mit Zertifikat.'), info('Einstell.bestätigen', 'Zeigt die Einstellungen.'), action('Einstellungen löschen', 'Entfernt die Anmeldung.', { note: 'Abgeblendet, bis eine Anmeldung eingerichtet ist.' })], 'Anmeldung in Firmennetzen.', { tags: 'radius, firmennetz' }),
  info('MAC-Adresse', 'Geräteadresse für die Freigabe im Router.'),
], 'WLAN ein- und ausschalten, Frequenzband, Firmennetz und MAC-Adresse.', { man: '7_0120', tags: 'wifi, wlan, wi-fi, 5 ghz, hotspot, router' });
const bluetooth = menu('Bluetooth-Einstell.', [
  choice('Bluetooth', enable, 'Schaltet Bluetooth ein oder aus.', { tags: 'bluetooth ausschalten', main: true }),
  info('Verbinden mit', 'Name und Zustand des verbundenen Geräts.'),
  info('Bluetooth-Adresse', 'Bluetooth-Adresse der Kamera.'),
], 'Bluetooth ein- und ausschalten und Verbindung anzeigen.', { man: '7_0130', tags: 'bt' });
const cameraName = action('Kameraname', 'Name, unter dem die Kamera in WLAN und Bluetooth erscheint. Bis zu 16 Zeichen.', { man: '7_0140', tags: 'gerätename, nickname' });
const errorDetails = info('Fehlerdetails', 'Erklärt den letzten Verbindungsfehler.', { man: '7_0150', tags: 'verbindungsfehler, fehlercode, err' });

const gps = menu('GPS-Geräteeinstellungen', [
  choice('GPS-Gerät wählen', '*Deaktiv. ; GPS-Empfänger ; Smartphone', 'Woher die Kamera den Standort bekommt.'),
  menu('Set up', [
    choice('Auto-Zeiteinstell.', '*~Deaktiv.|Disable', 'Stellt die Kamerauhr nach GPS.', { partial: true }),
    info('Pos.-Update Intervall', 'Wie oft der Standort aktualisiert wird.'),
    info('GPS-Informationsanzeige', 'Zeigt Breite, Länge, Höhe und Empfang.'),
  ], 'Einstellungen des GPS-Empfängers.', { note: 'Nur bei gewähltem GPS-Empfänger.' }),
], 'Schreibt den Aufnahmeort in Bilder, per Smartphone oder GPS-Empfänger.', { man: '7_0170', tags: 'gps, standort, geotagging, ort' });
const usbApp = choice('USB-Verbindungs-App wählen', '*Fotoimport/Fernbedienung ; UVC/UAC-Streaming ; Canon-App(s) für iPhone', 'Wofür die Kamera eine USB-Verbindung nutzt.', { man: '7_0180', tags: 'usb kabel, iphone kabel, computer erkennt kamera nicht, usb modus, webcam', dash: true });
const saveLoad = menu('Komm.-Einst.a. Karte speich./lad.', [action('Auf Karte speichern', 'Sichert die Netzwerkeinstellungen.'), action('Von Karte laden', 'Übernimmt gesicherte Netzwerkeinstellungen.')], 'Netzwerkeinstellungen sichern oder auf eine andere Kamera desselben Modells übertragen.', { man: '7_0190', tags: 'backup' });
const reset = action('Kommunikat.einst. zurücksetzen', 'Löscht alle WLAN-, Bluetooth- und Serververbindungen. Vor einem Verkauf empfehlenswert.', { man: '7_0200', tags: 'wlan zurücksetzen, reset, verkauf' });

export const pages = [
  page('Netzwerkfunktion', [phone, remote, utility, imageCanon, ftp, advanced]),
  page('Livestreaming', [usbStream, hdmiStream]),
  page('Netzwerkeinst.', [airplane, wifi, bluetooth, cameraName, errorDetails]),
  page('Versch. Einst.', [gps, usbApp, saveLoad, reset]),
];
