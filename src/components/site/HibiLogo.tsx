// 本来のロゴ（public/images/hibi-logo.png）をなぞったもの。大きく表示してもぼやけず、色は置いた場所の文字色になる
export default function HibiLogo() {
  return (
    <svg className="logo" viewBox="4 4 532 228" role="img" aria-label="Hibi" fill="currentColor">
      <path fillRule="evenodd" d="M4 7H49V98.5H156V7H200V228H156V131.5H49V228H4zM239 80.5 279 75V228H239zM314 4H355V92C366 79 381 71 401 71C443 71 468.5 105 468.5 151C468.5 200 438 232 393 232C376 232 362 227 352 218.5V228H314zM355 122.5V192.5C363 202 374 207.5 387 207.5C414 207.5 428.5 187 428.5 154C428.5 119 414 99.5 390 99.5C373 99.5 361 108 355 122.5zM493 80.5 532.5 75V228H493z" /><circle cx="259" cy="31" r="23.2" /><circle cx="512.8" cy="31" r="22.9" />
    </svg>
  );
}
