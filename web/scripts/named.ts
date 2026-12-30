/** The names of built files in some text. The name of the game looks like one, too. */
export const named = (text: string): string[] =>
  text.match(/(?<=["'`/(])(?!still-thinking\.)[\w.-]+-[\w-]{8}\.[a-z][a-z\d]{1,4}\b/g) ?? []
