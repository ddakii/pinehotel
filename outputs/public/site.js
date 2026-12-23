const defaultCopy = {
  "subtitle": [
    "An intimate Alpine escape, surrounded by nature.",
    "Një strehë intime alpine, e rrethuar nga natyra.",
    "Ein intimer Rückzugsort inmitten der Alpen."
  ],
  "intro": [
    "A slower rhythm.\nA higher altitude.",
    "Një ritëm më i qetë.\nMë lart në male.",
    "Mehr Ruhe.\nHoch oben."
  ],
  "welcome": [
    "Snow gathers on the branches outside. Inside, breakfast stretches into a second coffee. Since 2015, we’ve been welcoming guests to mornings like these at Pine.",
    "Jashtë, dëbora mbulon degët. Brenda, mëngjesi zgjat deri te kafja e dytë. Që nga viti 2015 ju mirëpresim në Pine.",
    "Draußen liegt Schnee auf den Zweigen. Drinnen bleibt Zeit für einen zweiten Kaffee. Seit 2015 heißen wir Sie im Pine willkommen."
  ],
  "mountain": [
    "Beyond the Slopes.",
    "Përtej pistave.",
    "Abseits der Pisten."
  ],
  "dining": [
    "Warmth, served slowly.",
    "Ngrohtësi në tryezë.",
    "Genuss mit Zeit."
  ],
  "food": [
    "A table by the window, bread to share and the last of the light filtering through the trees.",
    "Një tryezë pranë dritares, bukë për të ndarë dhe drita e fundit mes pemëve.",
    "Ein Tisch am Fenster, Brot zum Teilen und die letzten Sonnenstrahlen zwischen den Bäumen."
  ],
  "day": [
    "A Day at Pine",
    "Një ditë në Pine",
    "Ein Tag im Pine"
  ],
  "escape": [
    "Your mountain escape awaits.",
    "Malet ju presin.",
    "Die Berge erwarten Sie."
  ],
  "directions": [
    "Directions and ski access details coming soon.",
    "Udhëzimet për mbërritjen dhe pistat së shpejti.",
    "Informationen zur Anreise und zum Skigebiet folgen."
  ],
  "privacy": [
    "Demo · Contact and stay details are stored for booking management. Use sample data only.",
    "Demo · Të dhënat ruhen për rezervimin. Përdor vetëm të dhëna shembull.",
    "Demo · Kontaktdaten werden zur Buchung gespeichert. Nur Testdaten verwenden."
  ],
  "cancellation": [
    "Demo · Request cancellation via your private link. Changes require hotel confirmation.",
    "Demo · Kërko anulim përmes lidhjes private. Nevojitet konfirmim nga hoteli.",
    "Demo · Stornierung über Ihren privaten Link anfragen. Änderungen erfordern eine Bestätigung."
  ],
  "morning": [
    "A quiet morning",
    "Mëngjes i qetë",
    "Ein ruhiger Morgen"
  ],
  "slopes": [
    "Above the slopes",
    "Mbi pista",
    "Über den Pisten"
  ],
  "afternoon": [
    "Back to warmth",
    "Kthim në ngrohtësi",
    "Zurück ins Warme"
  ],
  "evening": [
    "An evening to remember",
    "Një mbrëmje e paharrueshme",
    "Ein besonderer Abend"
  ],
  "night": [
    "Stillness in the mountains",
    "Qetësi në male",
    "Bergstille"
  ]
}
function copyText(key){return esc(c.copy?.[key]?.[L]||defaultCopy[key][L]).replaceAll("\n","<br>")}
