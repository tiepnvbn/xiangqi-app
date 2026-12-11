// Registry of games shown on the hub. To add a game: add an entry here, an icon in Hub.jsx, and a case in Hub's router.
export const GAMES=[
  {id:'xiangqi',title:'Xiangqi',sub:'Chinese chess',desc:'Play the engine at 6 levels or a friend on the same screen, set up any position, scan a board from a photo.',tags:['vs engine','2 players','online','photo scan'],color:'#c0392b'},
  {id:'jieqi',title:'Jieqi',sub:'Hidden-piece Xiangqi',desc:'Every piece starts face-down and is revealed when it first moves. Pure nerve and luck.',tags:['vs engine','2 players','new'],color:'#b9803a'},
  {id:'chess',title:'Chess',sub:'Powered by Stockfish',desc:'Full rules, six engine levels from Beginner to full-strength Stockfish, review and PGN export.',tags:['vs engine','2 players','online','new'],color:'#7a8a4a'},
  {id:'caro',title:'Gomoku',sub:'Five in a row',desc:'Get five in a row first. Play the AI at 5 levels or a friend on the same screen.',tags:['vs AI','2 players','online','15×15 / 19×19'],color:'#2e86de'},
  {id:'go',title:'Go',sub:'Weiqi · Baduk',desc:'The classic game of territory. Play the AI at 5 levels or a friend, on 9×9, 13×13 or 19×19.',tags:['vs AI','2 players','online','9×9 / 13×13 / 19×19','new'],color:'#34495e'}];
