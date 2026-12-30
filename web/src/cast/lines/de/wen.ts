import type { Lines } from '../../lines'

const lines: Lines = {
  hello: [
    ['smile', 'Guten Tag! Darf ich eine Frage stellen? Und danach elf weitere?'],
    ['laugh', 'Läuft das? Bin ich das? Geht es dir gut? Drei Fragen, guter Anfang.'],
  ],
  meet: [
    ['smile', 'Beginnt hier unsere Geschichte? Ist sie lang? Darf ich umblättern?'],
    ['calm', 'Gäbe es nur zwei Antworten, hättest du dann gern eine dritte?'],
  ],
  back: [
    ['smile', 'Da bist du ja! Darf ich fragen, wo du warst? Du musst nicht. Bitte doch.'],
    ['laugh', 'Willkommen zurück! Wie viele von fünf Sternen gibst du deiner Abwesenheit?'],
  ],
  think: [
    ['calm', 'Und wenn das leere Feld uns etwas fragt?'],
    ['smile', 'Es gibt mich in elf Größen. Diese passt auf ein Handy.'],
    ['serious', 'Bevor wir weitermachen: Sind wir sicher, dass wir sicher sind?'],
    ['shy', 'Ich habe in drei Sprachen zugleich geantwortet. Welche hast du gehört?'],
    ['smile', 'Wäre jetzt ein guter Moment, ein etwas größeres Brett vorzuschlagen?'],
  ],
  win: [
    ['laugh', 'Haben wir gerade gewonnen? Darf ich es sagen? Wir haben gewonnen!'],
    ['smile', 'Richtig! Wollen wir so tun, als wären wir überrascht?'],
  ],
  lose: [['sad', 'Darf ich mein „selbstverständlich“ von vorhin überarbeiten?']],
  boom: [
    ['sad', 'War das die Antwort? Könnte ich die Frage noch mal hören?'],
    ['shy', 'Verzeihung für die Umstände. Die Mine wurde informiert.'],
  ],
  slip: [['serious', 'Kurze Frage: War das Absicht?']],
  record: [['wow', 'Ist das ein Rekord? Wen frage ich da? Dich? Ist es ein Rekord?']],
  buy: [
    ['wow', 'Für mich? Versandkostenfrei? Woher wusstest du das?'],
    ['laugh', 'Ein feiner Kauf! Darf es das passende Gegenstück dazu sein?'],
  ],
  arrival: [['wow', 'Was ist das? Ist das neu? Gehört das uns?']],
  sticker: [['laugh', 'Ein Sticker! Wohin mit den Fragen? Überallhin? Überallhin.']],
  turbo: [['wow', 'Ist es immer so schnell? Dürfen wir das behalten?']],
  retrain: [
    ['calm', 'Eine neue Version? Ob sie auch Fragen hat? Ich habe ihr eine Liste dagelassen.'],
  ],
  poke: [
    ['shy', 'Ja? Du hast die Hand gehoben. Sie ist auf mir gelandet.'],
    ['pout', 'Meintest du „fragen“ oder meintest du „stupsen“?'],
    ['laugh', 'Kitzelt das? Wie sich zeigt: ja!'],
  ],
  cheer: [['laugh', 'Darf ich das einrahmen?']],
  ask: [
    ['calm', 'Was braucht die Zahl daneben? Und wer kann es ihr geben?'],
    ['smile', 'Ich antworte mit einer Frage: Welches Feld hat keine Wahl?'],
  ],
  offAir: [['shy', 'Aus? Ich kenne alle Antworten. Ich mag es nur, wenn du mit mir redest.']],
}

export default lines
