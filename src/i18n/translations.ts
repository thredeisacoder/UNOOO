import type { CardColor, GameEvent } from '../engine/types'

export type Lang = 'vi' | 'en'

export const COLOR_NAMES: Record<Lang, Record<CardColor, string>> = {
  vi: {
    red: 'Đỏ',
    blue: 'Xanh dương',
    green: 'Xanh lá',
    yellow: 'Vàng',
  },
  en: {
    red: 'Red',
    blue: 'Blue',
    green: 'Green',
    yellow: 'Yellow',
  },
}

export const TEXT = {
  vi: {
    subtitle: '2–12 người chơi • Điện thoại, PC & Online',
    newGame: 'Thoát',
    rulesTitle: 'Luật chơi UNO',
    modeLabel: 'Chế độ chơi',
    modeAI: 'Đấu với Máy',
    modeAIDesc: 'Chơi ngay cùng 1–11 Bot thông minh',
    modePass: 'Chơi Chung Máy',
    modePassDesc: '2–12 người chuyền tay nhau trên 1 thiết bị',
    modeOnline: 'Phòng Online',
    modeOnlineDesc: 'Tạo phòng lấy mã mời bạn bè từ điện thoại & PC',
    playersLabel: 'Số người chơi (2–12)',
    playersUnit: 'người',
    deckDoubleNote: 'Từ 6 người trở lên tự động dùng 2 bộ bài (216 lá)',
    difficultyLabel: 'Độ khó AI',
    diffEasy: 'Dễ',
    diffMedium: 'Vừa',
    diffHard: 'Khó',
    speedLabel: 'Tốc độ hiệu ứng & lượt',
    speedSlow: 'Chậm',
    speedMedium: 'Vừa',
    speedFast: 'Nhanh',
    finishModeLabel: 'Cách kết thúc ván',
    finishLastPlace: 'Tìm người về bét',
    finishFirstWinner: '1 người về nhất',
    targetScoreLabel: 'Chế độ điểm',
    quickMatch: '1 Ván nhanh',
    pointsLabel: 'điểm',
    houseRulesLabel: 'Luật mở rộng',
    ruleStacking: 'Cộng dồn +2 / +4',
    ruleStackingDesc: 'Chồng +2 lên +2, hoặc +4 lên +2 / +4 để dồn phạt cho người sau',
    ruleDrawUntil: 'Rút đến khi có bài đánh',
    ruleDrawUntilDesc: 'Không có bài hợp lệ sẽ rút liên tục tới khi rút được lá đánh được',
    ruleSevenZero: 'Luật 7-0 Đổi bài',
    ruleSevenZeroDesc: 'Đánh lá 7 đổi bài với 1 người; đánh lá 0 xoay bài toàn bàn',
    ruleJumpIn: 'Cướp lượt (Jump-In)',
    ruleJumpInDesc: 'Có lá trùng y hệt màu và số/ký hiệu với bài vừa đánh thì được cướp lượt ngay',
    rulePlayPairs: 'Đánh đôi cùng màu cùng số',
    rulePlayPairsDesc: 'Cho phép đánh 2 lá giống hệt nhau (cùng màu & số) trong 1 lượt',
    playerNamesLabel: 'Tên người chơi',
    yourNameLabel: 'Tên & Avatar của bạn',
    startGame: 'Bắt đầu ván đấu',
    createRoom: 'Tạo phòng mới',
    joinRoom: 'Vào phòng bằng mã',
    roomCodePlaceholder: 'Nhập mã 6 ký tự (vd: A7K9P2)',
    joinRoomBtn: 'Tham gia phòng',
    connecting: 'Đang kết nối...',
    waitingRoom: 'Phòng chờ Online',
    roomCodeLabel: 'Mã phòng',
    copyCode: 'Chép mã',
    copyLink: 'Chép link mời',
    copied: 'Đã chép!',
    addBot: '+ Thêm Bot AI',
    removeBot: 'Xóa',
    hostBadge: 'Chủ phòng',
    youBadge: 'Bạn',
    botBadge: 'AI',
    waitingHostStart: 'Đang chờ chủ phòng bấm Bắt đầu...',
    needTwoPlayers: 'Cần ít nhất 2 người (hoặc thêm Bot AI) để bắt đầu',
    leaveRoom: 'Rời phòng',
    roomCapacity: 'Sức chứa tối đa 12 người',
    errRoomNotFound: 'Không tìm thấy mã phòng này hoặc chủ phòng đã thoát.',
    errRoomFull: 'Phòng đã đủ 12 người chơi.',
    errAlreadyStarted: 'Phòng đã vào trận và không còn ghế trống để vào lại.',
    errInvalidCode: 'Vui lòng nhập đủ 6 ký tự mã phòng.',
    yourTurn: 'Lượt của bạn!',
    turnOf: 'Lượt của',
    drawPile: 'Rút bài',
    discardPile: 'Bài vừa đánh',
    activeColor: 'Màu hiện tại',
    takePenalty: 'Bốc',
    cards: 'lá',
    card: 'lá',
    playDrawnQuestion: 'Bạn vừa rút được lá đánh được!',
    playNow: 'Đánh luôn',
    keepCard: 'Giữ lại',
    chooseColor: 'Chọn màu tiếp theo',
    chooseSwap: 'Chọn người để đổi bài (Lá 7)',
    shoutUno: 'HÔ UNO!',
    unoReady: 'ĐÃ HÔ UNO!',
    unoPrepareBanner: 'Còn 2 lá! Bấm HÔ UNO! trước khi đánh',
    unoUrgentBanner: 'Chỉ còn 1 lá! HÔ UNO NGAY kẻo bị bắt +2!',
    dirClockwise: 'Thuận chiều',
    dirCounterClockwise: 'Ngược chiều',
    catchUno: 'BẮT BÀI!',
    passHandoffTitle: 'Chuyển máy cho',
    passHandoffDesc: 'Đảm bảo những người khác không nhìn thấy màn hình rồi nhấn nút bên dưới.',
    revealHand: 'Xem bài của tôi',
    roundWinner: 'Thắng vòng',
    matchWinner: 'Vô địch trận đấu!',
    lastPlaceLoser: 'Về Bét (Thua cuộc)',
    rankLabel: 'Hạng',
    finishedRankBanner: 'Bạn đã về hạng',
    watchingForLoser: 'Đang theo dõi tìm người về bét...',
    fastForward: 'Tua nhanh xem kết quả',
    roundScoreAdded: 'Điểm cộng vòng này',
    scoreboard: 'Bảng xếp hạng',
    nextRound: 'Ván tiếp theo',
    playAgain: 'Chơi lại từ đầu',
    backToLobby: 'Về màn hình chính',
    sortHand: 'Xếp bài',
    history: 'Lịch sử',
    playableCount: 'lá đánh được',
    hintPlayable: 'Chạm lá phát sáng để đánh',
    hintMustDraw: 'Chưa có bài hợp lệ — chạm Bộ bài để rút',
    hintStacking: 'Đánh +2/+4 để đẩy tiếp hoặc bấm Bốc bài',
    soundOn: 'Âm thanh: Bật',
    soundOff: 'Âm thanh: Tắt',
    shortcutsHint: 'Phím tắt PC: Space rút bài • U hô UNO • C bắt bài • 1–4 chọn màu',
    aiThinking: 'đang chọn bài...',
    round: 'Vòng',
    nextUp: 'Tiếp theo:',
    actionSkip: 'CẤM LƯỢT!',
    actionReverse: 'ĐẢO CHIỀU!',
    actionUno: 'UNO!!',
    actionCatch: 'BẮT BÀI +2!',
    actionSwap: 'ĐỔI BÀI!',
    actionRotate: 'XOAY BÀI TOÀN BÀN!',
    actionDraw: 'BỐC BÀI!',
    actionStackPenalty: 'BỊ DÍNH',
    actionRankOut: 'VỀ HẠNG',
    actionJumpIn: 'CƯỚP LƯỢT!',
    actionPair: 'ĐÁNH ĐÔI ×2!',
    playPairBtn: 'Đánh đôi',
    jumpInHint: '⚡ Có lá trùng y hệt! Chạm lá viền tím để CƯỚP LƯỢT ngay',
    pairBadge: '×2',
    stackActiveBanner: 'ĐANG DỒN BÀI',
    yourTurnToast: 'ĐẾN LƯỢT BẠN!',
    yourTurnStackToast: 'BẠN ĐANG BỊ DỒN BÀI! Đánh +2/+4 để chuyển hoặc bấm Bốc',
    youGotHitBanner: '💥 BẠN VỪA BỊ DÍNH',
    chatTitle: 'Trò chuyện',
    chatPlaceholder: 'Nhập tin nhắn...',
    chatSend: 'Gửi',
    chatEmpty: 'Chưa có tin nhắn nào. Hãy gửi lời chào!',
    reconnectingInfo: 'Mất kết nối tới phòng — nhấn Tham gia phòng để vào lại ghế của bạn!',
  },
  en: {
    subtitle: '2–12 Players • Mobile, Desktop & Online Rooms',
    newGame: 'Leave',
    rulesTitle: 'UNO Rules',
    modeLabel: 'Game Mode',
    modeAI: 'Solo vs AI',
    modeAIDesc: 'Play right away against 1–11 smart AI bots',
    modePass: 'Pass & Play',
    modePassDesc: '2–12 friends sharing one phone or PC',
    modeOnline: 'Online Room',
    modeOnlineDesc: 'Create a room code and invite friends across Mobile & PC',
    playersLabel: 'Players (2–12)',
    playersUnit: 'players',
    deckDoubleNote: '6+ players automatically use a double deck (216 cards)',
    difficultyLabel: 'AI Difficulty',
    diffEasy: 'Easy',
    diffMedium: 'Medium',
    diffHard: 'Hard',
    speedLabel: 'Animation & Turn Speed',
    speedSlow: 'Slow',
    speedMedium: 'Normal',
    speedFast: 'Fast',
    finishModeLabel: 'Win Condition',
    finishLastPlace: 'Play to Last Place',
    finishFirstWinner: 'First to 0 Cards',
    targetScoreLabel: 'Match Target',
    quickMatch: 'Quick Match',
    pointsLabel: 'pts',
    houseRulesLabel: 'House Rules',
    ruleStacking: 'Stack +2 / +4',
    ruleStackingDesc: 'Stack +2 on +2, or +4 on +2 / +4 to pass the draw penalty forward',
    ruleDrawUntil: 'Draw Until Playable',
    ruleDrawUntilDesc: 'Keep drawing cards until you find a playable card',
    ruleSevenZero: '7-0 Hand Swap',
    ruleSevenZeroDesc: 'Playing 7 swaps hands with a player; playing 0 rotates all hands',
    ruleJumpIn: 'Jump-In (Steal Turn)',
    ruleJumpInDesc: 'Play an exact match (same color & value) out of turn to steal the turn immediately',
    rulePlayPairs: 'Play Identical Pairs',
    rulePlayPairsDesc: 'Drop 2 identical cards (same color & value) together in one turn',
    playerNamesLabel: 'Player Names',
    yourNameLabel: 'Your Name & Avatar',
    startGame: 'Start Match',
    createRoom: 'Create Online Room',
    joinRoom: 'Join with Room Code',
    roomCodePlaceholder: 'Enter 6-char code (e.g. A7K9P2)',
    joinRoomBtn: 'Join Room',
    connecting: 'Connecting...',
    waitingRoom: 'Online Waiting Room',
    roomCodeLabel: 'Room Code',
    copyCode: 'Copy Code',
    copyLink: 'Copy Invite Link',
    copied: 'Copied!',
    addBot: '+ Add AI Bot',
    removeBot: 'Remove',
    hostBadge: 'Host',
    youBadge: 'You',
    botBadge: 'AI',
    waitingHostStart: 'Waiting for the host to start the match...',
    needTwoPlayers: 'Need at least 2 players (or add an AI Bot) to start',
    leaveRoom: 'Leave Room',
    roomCapacity: 'Up to 12 players per room',
    errRoomNotFound: 'Room not found or the host has disconnected.',
    errRoomFull: 'This room already has 12 players.',
    errAlreadyStarted: 'Match already started and no disconnected seat matches you.',
    errInvalidCode: 'Please enter a valid 6-character room code.',
    yourTurn: 'Your Turn!',
    turnOf: 'Turn:',
    drawPile: 'Draw',
    discardPile: 'Discard',
    activeColor: 'Active Color',
    takePenalty: 'Take',
    cards: 'cards',
    card: 'card',
    playDrawnQuestion: 'You drew a playable card!',
    playNow: 'Play Now',
    keepCard: 'Keep',
    chooseColor: 'Pick Next Color',
    chooseSwap: 'Pick a player to swap hands (7)',
    shoutUno: 'SHOUT UNO!',
    unoReady: 'UNO CALLED!',
    unoPrepareBanner: '2 cards left! Press SHOUT UNO! before playing',
    unoUrgentBanner: '1 card left! SHOUT UNO NOW or get +2 penalty!',
    dirClockwise: 'Clockwise',
    dirCounterClockwise: 'Counter-CW',
    catchUno: 'CATCH UNO!',
    passHandoffTitle: 'Pass device to',
    passHandoffDesc: 'Make sure other players are not peeking, then tap below.',
    revealHand: 'Show My Hand',
    roundWinner: 'Round Winner',
    matchWinner: 'Match Champion!',
    lastPlaceLoser: 'Last Place (Loser)',
    rankLabel: 'Rank',
    finishedRankBanner: 'You finished Rank',
    watchingForLoser: 'Watching the remaining players battle for last place...',
    fastForward: 'Fast Forward to Result',
    roundScoreAdded: 'Points earned this round',
    scoreboard: 'Scoreboard',
    nextRound: 'Next Round',
    playAgain: 'Play Again',
    backToLobby: 'Back to Lobby',
    sortHand: 'Sort',
    history: 'Log',
    playableCount: 'playable',
    hintPlayable: 'Tap a glowing card to play',
    hintMustDraw: 'No playable card — tap Draw Pile',
    hintStacking: 'Stack +2/+4 or tap Draw Pile to take penalty',
    soundOn: 'Sound: On',
    soundOff: 'Sound: Off',
    shortcutsHint: 'PC keys: Space to draw • U for UNO • C to catch • 1–4 pick color',
    aiThinking: 'picking a card...',
    round: 'Round',
    nextUp: 'Next:',
    actionSkip: 'SKIPPED!',
    actionReverse: 'REVERSED!',
    actionUno: 'UNO!!',
    actionCatch: 'CAUGHT +2!',
    actionSwap: 'HAND SWAP!',
    actionRotate: 'ALL HANDS ROTATE!',
    actionDraw: 'DREW CARDS!',
    actionStackPenalty: 'HIT WITH',
    actionRankOut: 'FINISHED',
    actionJumpIn: 'JUMP-IN!',
    actionPair: 'DOUBLE PLAY ×2!',
    playPairBtn: 'Play Pair',
    jumpInHint: '⚡ Exact match! Tap glowing purple card to JUMP-IN now',
    pairBadge: '×2',
    stackActiveBanner: 'STACKING ACTIVE',
    yourTurnToast: 'YOUR TURN!',
    yourTurnStackToast: 'INCOMING DRAW! Stack +2/+4 or draw',
    youGotHitBanner: '💥 YOU JUST DREW',
    chatTitle: 'Room Chat',
    chatPlaceholder: 'Type a message...',
    chatSend: 'Send',
    chatEmpty: 'No messages yet. Say hi!',
    reconnectingInfo: 'Disconnected from room — tap Join Room to reclaim your seat!',
  },
} as const

export function formatEventMessage(event: GameEvent, lang: Lang): string {
  const colorName = event.color ? COLOR_NAMES[lang][event.color] : ''
  if (lang === 'vi') {
    switch (event.kind) {
      case 'play':
        return `${event.playerName} đánh ${colorName} ${event.value?.toUpperCase() ?? ''}`
      case 'draw':
        return `${event.playerName} rút ${event.count ?? 1} lá`
      case 'skip':
        return event.targetName
          ? `${event.playerName} cấm lượt ${event.targetName}!`
          : `${event.playerName} bị mất lượt mở màn!`
      case 'reverse':
        return `${event.playerName} đảo chiều vòng chơi!`
      case 'draw2':
        return event.targetName
          ? `${event.playerName} đánh +2 (${colorName}) → ${event.targetName} (tổng +${event.count ?? 2})`
          : `${event.playerName} kích hoạt +${event.count ?? 2}!`
      case 'wild':
        return `${event.playerName} đổi sang màu ${colorName}`
      case 'wild4':
        return event.targetName
          ? `${event.playerName} đánh +4 (${colorName}) → ${event.targetName} (tổng +${event.count ?? 4})`
          : `${event.playerName} cộng dồn +${event.count ?? 4} (${colorName})!`
      case 'uno':
        return `${event.playerName} hô lớn UNO!!`
      case 'catch':
        return `${event.playerName} bắt bài ${event.targetName} (+${event.count ?? 2} lá)!`
      case 'swap':
        return `${event.playerName} đổi toàn bộ bài với ${event.targetName}!`
      case 'rotate':
        return `${event.playerName} đánh lá 0 — xoay bài cả bàn!`
      case 'stack-penalty':
        return `${event.playerName} bị dính +${event.count} lá bài!`
      case 'jump-in':
        return `⚡ ${event.playerName} CƯỚP LƯỢT bằng ${colorName} ${event.value?.toUpperCase() ?? ''}!`
      case 'pair':
        return `${event.playerName} đánh đôi ${colorName} ${event.value?.toUpperCase() ?? ''} (×2)!`
      case 'rank-out':
        return `${event.playerName} hết bài — Về hạng #${event.rank ?? 1}!`
      case 'win':
        return event.targetName
          ? `${event.playerName} về nhất • ${event.targetName} về bét!`
          : `${event.playerName} về nhất (+${event.count ?? 0} điểm)!`
      case 'info':
        return `Bắt đầu ván đấu! Màu hiện tại: ${colorName}`
    }
  }

  switch (event.kind) {
    case 'play':
      return `${event.playerName} played ${colorName} ${event.value?.toUpperCase() ?? ''}`
    case 'draw':
      return `${event.playerName} drew ${event.count ?? 1} card(s)`
    case 'skip':
      return event.targetName
        ? `${event.playerName} skipped ${event.targetName}!`
        : `${event.playerName} was skipped on start!`
    case 'reverse':
      return `${event.playerName} reversed direction!`
    case 'draw2':
      return event.targetName
        ? `${event.playerName} played +2 (${colorName}) → ${event.targetName} (total +${event.count ?? 2})`
        : `${event.playerName} stacked +${event.count ?? 2}!`
    case 'wild':
      return `${event.playerName} switched color to ${colorName}`
    case 'wild4':
      return event.targetName
        ? `${event.playerName} played +4 (${colorName}) → ${event.targetName} (total +${event.count ?? 4})`
        : `${event.playerName} stacked +${event.count ?? 4} (${colorName})!`
    case 'uno':
      return `${event.playerName} shouted UNO!!`
    case 'catch':
      return `${event.playerName} caught ${event.targetName} (+${event.count ?? 2} cards)!`
    case 'swap':
      return `${event.playerName} swapped hands with ${event.targetName}!`
    case 'rotate':
      return `${event.playerName} played 0 — all hands rotated!`
    case 'stack-penalty':
      return `${event.playerName} got hit with +${event.count} cards!`
    case 'jump-in':
      return `⚡ ${event.playerName} JUMPED IN with ${colorName} ${event.value?.toUpperCase() ?? ''}!`
    case 'pair':
      return `${event.playerName} played a pair of ${colorName} ${event.value?.toUpperCase() ?? ''} (×2)!`
    case 'rank-out':
      return `${event.playerName} finished Rank #${event.rank ?? 1}!`
    case 'win':
      return event.targetName
        ? `${event.playerName} finished 1st • ${event.targetName} came in last!`
        : `${event.playerName} won the round (+${event.count ?? 0} pts)!`
    case 'info':
      return `Match started! Active color: ${colorName}`
  }
}
