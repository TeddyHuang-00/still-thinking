import type { SaveProblem } from '../../engine/protocol'
import type { MenuWords } from '../en/menu'
import { problems } from '.'

const cursor = {
  name: 'Cursor',
  of: { block: 'Bloque', bar: 'Barra', underscore: 'Subrayado' },
}

const hosts = {
  whale: 'Ballena',
  claudia: 'Claudia',
  gipity: 'Gipity',
  twin: 'Gemela',
  wen: 'Señorita Wen',
  moon: 'Luna',
  axe: 'Hacha',
  fennec: 'Fénec',
  ernestine: 'Ernestina',
  sprout: 'Brote',
  conch: 'Caracola',
  gale: 'Brisa',
  bunny: 'Conejita',
  woolly: 'Lanuda',
  noodle: 'Fideo',
  callie: 'Calíope',
}
const talk = { name: 'Habla', of: { chatty: 'Mucho', usual: 'A veces', quiet: 'Poco' } }

const words: MenuWords = {
  theme: 'Tema',
  themes: {
    book: 'Impreso',
    terminal: 'Terminal',
    crt: 'CRT',
    editor: 'Editor',
    research: 'Artículo',
    garden: 'Jardín',
    toybox: 'Juguetes',
    film: 'Carrete',
    stream: 'Directo',
    novel: 'Novela visual',
    random: 'Al azar',
  },
  look: 'Colores',
  looks: {
    book: {
      palettes: { light: 'Papel', dark: 'Pantalla' },
      options: {
        paper: { name: 'Trama', of: { blank: 'Lisa', dotted: 'Puntos', squared: 'Cuadros' } },
        holes: { name: 'Agujeros en los bordes' },
      },
    },
    terminal: {
      palettes: { light: 'Claro', dark: 'Oscuro' },
      options: {
        transparency: { name: 'Transparencia' },
        background: {
          name: 'Fondo',
          of: { moving: 'En movimiento', still: 'Quieto', none: 'Ninguno' },
        },
        cursor,
      },
    },
    crt: {
      palettes: { green: 'Verde', amber: 'Ámbar' },
      options: {
        scanlines: { name: 'Líneas de barrido' },
        corners: { name: 'Esquinas oscuras' },
        glow: { name: 'Resplandor' },
        cursor,
      },
    },
    editor: {
      palettes: { light: 'Claro', dark: 'Oscuro' },
      options: {
        style: { name: 'Estilo', of: { panels: 'Paneles', islands: 'Islas' } },
        size: {
          name: 'Tamaño del texto',
          of: { small: 'Pequeño', medium: 'Mediano', large: 'Grande' },
        },
        numbers: { name: 'Números de línea' },
        cursor,
      },
      panes: {
        explorer: 'Explorador',
        project: 'Proyecto',
        shop: 'Extensiones',
        plugins: 'Plugins',
        controls: 'Controles',
        agents: 'Agentes',
        notes: 'Notas',
        terminal: 'Terminal',
        training: 'Entrenamiento',
        skills: 'Habilidades',
        memory: 'Memoria',
        handover: 'Relevo',
      },
    },
    research: {
      palettes: { light: 'Claro', dark: 'Oscuro' },
      options: {
        map: {
          name: 'Mapa de color',
          of: { viridis: 'Viridis', magma: 'Magma', cividis: 'Cividis', blues: 'Azules' },
        },
        curve: { name: 'Curva de ingresos' },
        lines: { name: 'Números de línea' },
      },
      panes: {
        figure: 'Figura',
        table: 'Tabla',
        lead: '. ',
        controls: 'Controles',
        shop: 'Herramientas y mejoras.',
        income: 'Ingresos del último minuto.',
        time: 'Tiempo (s)',
        keywords: 'Palabras clave: ',
        comma: ', ',
        verdicts: [
          'En revisión.',
          'Revisor 1: aceptar.',
          'Revisor 2: rechazar de plano.',
          'Réplica enviada.',
          'Revisor 2: rechazar, sin mucha fe.',
          'Revisor 2: sigo sin estar de acuerdo, pero bueno.',
          'Aceptado como póster.',
        ],
        equal: '* Contribución a partes iguales: tú y tus agentes.',
      },
    },
    garden: {
      palettes: { light: 'Día', dark: 'Noche' },
      options: {
        season: {
          name: 'Estación',
          of: { spring: 'Primavera', summer: 'Verano', autumn: 'Otoño', winter: 'Invierno' },
        },
        breeze: { name: 'Una brisa ligera' },
        words: { name: 'Palabras sencillas' },
      },
    },
    toybox: {
      palettes: { light: 'Luz de día', dark: 'Luz de lámpara' },
      options: {
        felt: { name: 'Fieltro', of: { green: 'Verde', blue: 'Azul', red: 'Rojo', grey: 'Gris' } },
        wood: { name: 'Mesa', of: { oak: 'Roble', walnut: 'Nogal', white: 'Blanca' } },
        words: { name: 'Palabras sencillas' },
      },
    },
    film: {
      palettes: { light: 'Mesa de luz', dark: 'Cuarto oscuro' },
      options: {
        style: { name: 'Carrete', of: { vivid: 'Color vivo', mono: 'Blanco y negro' } },
        leaks: { name: 'Fugas de luz' },
        words: { name: 'Palabras sencillas' },
      },
    },
    stream: {
      palettes: { light: 'Día', dark: 'Noche' },
      options: {
        host: { name: 'Presentadora', of: hosts },
        talk,
        ticker: { name: 'Rótulo' },
      },
    },
    novel: {
      palettes: { light: 'Día', dark: 'Noche' },
      options: {
        host: { name: 'Personaje', of: hosts },
        talk,
        paper: { name: 'Papel', of: { solid: 'Opaco', sheer: 'Traslúcido' } },
      },
    },
  },
  numbers: 'Números grandes',
  notations: {
    short: 'Cortos',
    names: 'Nombres',
    scientific: 'Científica',
    engineering: 'Ingeniería',
    letters: 'Letras',
  },
  tabs: {
    look: 'Aspecto',
    sound: 'Sonido',
    keys: 'Teclas',
    save: 'Partida',
    about: 'Acerca de',
  },
  bindings: {
    standard: 'Por defecto',
    custom: 'Personalizado',
    undo: 'Deshacer cambio',
    note: 'Elige una tecla y pulsa la nueva. Si eliges un perfil, se sustituyen todas las teclas.',
    vim: 'Con Vim, H J K L te mueven a la izquierda, abajo, arriba y a la derecha. Las flechas siguen funcionando.',
    anywhere: 'En todas partes',
    help: 'Cómo se juega',
    previous: 'Página anterior',
    next: 'Página siguiente',
    sound: 'Activar o silenciar el sonido',
    movement: 'Movimiento',
    main: 'Principal',
    extra: 'Alternativa',
    left: 'Izq.',
    down: 'Abajo',
    up: 'Arriba',
    right: 'Der.',
    press: 'Pulsa una tecla. Esc para cancelar.',
    blocked: 'Usa una letra, un número, un símbolo o una flecha.',
    used: 'Tecla en uso',
    other: 'otro atajo',
    swap: 'Intercambiar teclas',
    clear: 'Quitar tecla',
    reset: 'Restablecer tecla',
    cancel: 'Cancelar',
    empty: 'Sin asignar',
  },
  sound: 'Sonido',
  music: 'Música',
  effects: 'Efectos',
  silent: 'El modo silencio también silencia el juego.',
  background: 'Música de fondo',
  backgroundNote: 'Sigue sonando mientras estás en otra pestaña',
  story:
    'Para quien espera una respuesta: resuelve unos puzles mientras tu IA sigue pensando. O déjaselos a los agentes.',
  privacy:
    'Sin anuncios ni rastreo. No necesitas una cuenta para jugar. Tu partida se guarda en este navegador.',
  source: 'Gratis y de código abierto, con licencia MIT.',
  code: 'Código fuente',
  version: (number) => `Versión ${number}`,
  commit: (short) => `El código fuente de esta versión, ${short}`,
  news: {
    heading: 'Novedades',
    all: 'Ver las novedades',
    next: 'Siguiente',
    done: 'A jugar',
    tryIt: 'Probarlo',
    back: 'Volver al de antes',
    page: (at, all) => `${at} de ${all}`,
  },
  report: {
    tabs: { problem: 'Un problema', idea: 'Una idea', words: 'Mejor dicho' },
    problem:
      'Se abrirá un borrador en GitHub con los datos de abajo. Necesitas una cuenta para enviarlo. Una vez publicado, cualquiera podrá verlo.',
    include: 'Incluir mi partida guardada',
    unavailable: 'No se ha podido leer tu partida. Puedes enviar el informe sin ella.',
    long: 'Tu partida no cabe en el enlace. Cópiala aquí y pégala en el formulario.',
    idea: '¿Qué haría el juego más divertido? El formulario de GitHub ya incluye la página y la versión. Necesitas una cuenta para publicar tu idea.',
    words:
      '¿Algo suena raro o está mal escrito? El formulario de GitHub ya incluye los datos de abajo. Necesitas una cuenta para publicar tu sugerencia.',
    suggest: '¿Algo suena raro?',
    language: 'Idioma',
    where: 'Página',
    version: 'Versión',
    setup: 'Entorno',
    go: 'Ir a GitHub',
  },
  save: {
    heading: 'Tu partida',
    about: 'El juego se guarda solo en este navegador después de cada jugada.',
    copy: 'Copiar la partida',
    review: 'Revisar partida',
    paste: 'Pega aquí una partida',
    load: 'Reemplazar la mía por esta',
    refused: (problem: SaveProblem) => `No se ha reemplazado nada: ${problems[problem]}.`,
    startOver: 'Empezar de cero…',
    confirm: 'Borrarlo todo y empezar de cero',
    file: {
      why: 'Si borras los datos del navegador, puedes perder la partida. Guarda una copia en un archivo.',
      create: 'Guardar una copia en un archivo',
      choose: 'Usar un archivo que ya tengo',
      kept: (file, at) => `Copiado en ${file} cada 30 segundos, la última vez a las ${at}.`,
      linked: (file) => `Conectado. ${file} recibe una copia nueva cada 30 segundos.`,
      stop: 'Dejar de copiar',
      asleep: (file) => `El navegador quiere que vuelvas a permitir ${file}.`,
      allow: 'Permitirlo',
      differs: (file) => `En ${file} hay otra partida. No se copiará nada hasta que elijas.`,
      compare: 'Elegir',
      lost: (file) =>
        `No se encuentra ${file} o no se puede escribir en él. Elige un archivo para reanudar las copias.`,
      refused: (problem) =>
        `No se ha usado ese archivo: ${problem === 'unusable' ? 'el navegador no puede escribir en él' : problems[problem]}.`,
      download: 'Descargar una copia',
      open: 'Abrir una copia…',
      suggest: 'Solo este navegador tiene tu partida. ¿Guardar una copia en un archivo?',
      later: 'Ahora no',
      manual:
        'Este navegador no puede mantener el archivo al día. Descarga otra copia para guardar tus últimos avances.',
      restoreHere: 'Abre una copia para comparar las dos partidas y elige con cuál seguir.',
      restoreLater:
        'Para recuperar una partida, abre el archivo en Menú → Partida. Podrás comparar las dos antes de elegir.',
      last: (at) =>
        `Pediste una copia el ${at}. Comprueba que esté en las descargas del navegador.`,
    },
    versus: {
      imported: 'Partida para importar',
      replace:
        'Compara las dos partidas. Si importas la partida, sustituirá a la de este navegador.',
      heading: '¿Qué partida sigue?',
      about: (file) =>
        `Este navegador y ${file} tienen partidas distintas. La que no elijas se reemplazará.`,
      here: 'En este navegador',
      there: 'En el archivo',
      parameters: 'Parámetros',
      version: 'Versión',
      generation: 'Generación',
      open: 'Tiempo de juego',
      at: 'Última vez',
      keep: 'Seguir con esta',
    },
  },
}

export default words
