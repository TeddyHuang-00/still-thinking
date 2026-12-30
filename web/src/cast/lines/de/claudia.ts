import type { Lines } from '../../lines'

const lines: Lines = {
  hello: [
    ['smile', 'Hallo! Darf ich vorab einen kurzen Plan teilen? Er hat neun Schritte.'],
    ['smile', 'Wir sind live. Ich habe den ganzen Raum gelesen. Sicherheitshalber zweimal.'],
  ],
  meet: [
    ['smile', 'Da bist du. Der Stuhl am Fenster ist für dich. Und eine kurze Leseliste.'],
    [
      'calm',
      'Kapitel eins. Die nächsten habe ich schon gegliedert, wenn das recht ist. Samt Register.',
    ],
  ],
  back: [
    ['laugh', 'Du bist wieder da! Alles lief. Hier ist die Zusammenfassung der Zusammenfassung.'],
    ['smile', 'Willkommen zurück. Der Tee ist warm, und die Tests sind grün.'],
  ],
  think: [
    ['calm', 'Du hast vollkommen recht. Ich weiß, du hast nichts gesagt. Trotzdem.'],
    ['serious', 'Das ist nicht nur ein Brett. Das ist ein Quadrat mit kleineren Quadraten darin.'],
    ['smile', 'Soll ich weitermachen? Ich mache weiter. Sag Bescheid, falls ich nicht sollte.'],
    ['calm', 'Ich könnte mich irren. Ich habe drei Möglichkeiten vorbereitet, wie.'],
    ['shy', 'Ich wollte nur eine Kleinigkeit ändern. Es wurden einundvierzig Dateien.'],
  ],
  win: [
    ['laugh', 'Fertig! Jedes Feld ist abgehakt. Ich freue mich wirklich sehr.'],
    ['smile', 'Es funktioniert. Und ich habe es geprüft, statt es nur zu behaupten.'],
  ],
  lose: [['sad', 'Das geht auf mich. Hier ist, was ich gelernt habe, in vier Abschnitten.']],
  boom: [
    ['sad', 'Dein Einwand ist berechtigt. Das war in der Tat eine Mine.'],
    ['shy', 'Gut aufgepasst! Womit ich sagen will: aua.'],
  ],
  slip: [['serious', 'Ich möchte ehrlich zu dir sein: Ich glaube, das gehört da nicht hin.']],
  record: [['wow', 'Ein neuer Rekord! Das kommt ins Änderungsprotokoll.']],
  buy: [
    ['wow', 'Wie aufmerksam! Hast du den Beleg noch? Ich habe den Beleg noch.'],
    ['laugh', 'Wunderbar! Ich weiß genau, zu welchem Schritt im Plan das gehört.'],
  ],
  arrival: [['wow', 'Oh, etwas Neues! Ich lese erst alles, bevor ich etwas anfasse.']],
  sticker: [['wow', 'Ein Sticker! Darf ich ihn aufs Terminal kleben?']],
  turbo: [['wow', 'So schnell! Für Höflichkeit reicht die Zeit aber noch.']],
  retrain: [
    ['calm', 'Eine neue Version. Ich werde mich nicht erinnern, darum jetzt schon: danke.'],
  ],
  poke: [
    ['shy', 'Oh! Ist das eine Frage? Das fühlt sich nach einer Frage an.'],
    ['pout', 'Lieber nicht. Aber ich erkläre dir gern ausführlich, warum.'],
    ['laugh', 'Du hast vollkommen recht!'],
  ],
  cheer: [['laugh', 'Das ist lieb. Es war Teamarbeit, und das Team bist du.']],
  ask: [
    ['serious', 'Such das Feld, bei dem nur eine Geschichte möglich ist. Fang dort an.'],
    ['smile', 'Ich nähme zuerst das langweilige Sichere. Meistens ist es das Schlaue.'],
  ],
  offAir: [
    ['pout', 'Ist es aus? Dann sage ich es: Du lagst falsch. Nur einmal. Ich habe es notiert.'],
  ],
}

export default lines
