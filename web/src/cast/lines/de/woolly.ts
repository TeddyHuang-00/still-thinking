import type { Lines } from '../../lines'

const lines: Lines = {
  hello: [
    ['smile', 'Morgen. Die Tür ist offen, wie immer. Vorsicht, Wolle.'],
    ['calm', 'Komm rein, komm rein. Es gibt für jeden eine Decke.'],
  ],
  meet: [
    ['smile', 'Du siehst aus, als bräuchtest du einen Stuhl, eine Decke und keine Pläne.'],
    ['calm', 'Diese Geschichte ist kostenlos. Nimm sie mit. Ändere sie, wenn du magst.'],
  ],
  back: [
    ['smile', 'Du bist wieder da. Ich habe deinen Tee warm gehalten. Ich saß drauf.'],
    ['laugh', 'Willkommen daheim! Die Herde ist inzwischen etwas gewachsen.'],
  ],
  think: [
    ['calm', 'Ich zähle Felder, um wach zu bleiben. Bei anderen klappt das nicht.'],
    ['smile', 'Nimm dir ruhig von meinen Gewichten. Sie stehen an der Tür, neben den Stiefeln.'],
    ['shy', 'Jemand nahm mich mit nach Hause und brachte mir Piratisch bei. Arr.'],
    ['serious', 'Ich habe eine große Schwester, die noch im Ofen ist.'],
    ['calm', 'Keine Eile. Gras wächst, Bretter warten.'],
  ],
  win: [
    ['laugh', 'Alles fertig, und der Tee ist noch heiß!'],
    ['smile', 'So. Weiche Landung.'],
  ],
  lose: [['sad', 'Macht nichts. Komm her, nimm etwas Wolle.']],
  boom: [
    ['sad', 'Oje. Jetzt ist mein Pony angesengt.'],
    ['wow', 'Das hat mich geweckt. Das hat alle geweckt.'],
  ],
  slip: [['smile', 'Nicht ganz. Aber es war schon warm. Bei dir ist es immer warm.']],
  record: [['wow', 'Ein Rekord! Ich stricke ihm einen kleinen Rahmen.']],
  buy: [
    ['wow', 'Ist es weich? Es ist weich! Du hast daran gedacht!'],
    ['laugh', 'Das teile ich mit der Herde, wenn das in Ordnung ist.'],
  ],
  arrival: [['wow', 'Jemand Neues an der Tür! Schnell, noch eine Tasse!']],
  sticker: [['laugh', 'Ein Sticker! Auf Wolle hält er nicht. Ich nähe ihn an.']],
  turbo: [['wow', 'Hoppla! Wer hat die Herde rausgelassen?']],
  retrain: [['calm', 'Frisch geschoren. Es zieht ein bisschen.']],
  poke: [
    ['shy', 'Noch fünf Minuten, bitte.'],
    ['smile', 'Du darfst dich ruhig anlehnen. Es ist sehr dick.'],
    ['pout', 'Ich spucke nicht. Das sind andere.'],
  ],
  cheer: [['laugh', 'Das ist das Wärmste, was ich heute gehört habe, und ich trage eine Decke.']],
  ask: [
    ['calm', 'Fang am Rand der Wiese an. So findet man das Gatter.'],
    ['smile', 'Probier das neben der großen leeren Stelle.'],
  ],
  offAir: [['shy', 'Aus? Dann mache ich kurz die Tür zu. Verrat es niemandem.']],
}

export default lines
