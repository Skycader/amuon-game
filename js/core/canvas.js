const canvas = document.getElementById("field");
const ctx = canvas.getContext("2d");
let W = (canvas.width = window.innerWidth);
let H = (canvas.height = window.innerHeight);

// зум: 1 = как раньше, >1 приближение (до 10x), <1 обзор шире (до 0.1x)
const ZOOM_MIN = 0.1;
const ZOOM_MAX = 10;
let zoom = 1;
let zoomTarget = 1;
// размер видимой части мира (в мировых пикселях). Весь рендер и камера
// работают в этих единицах, а ctx.setTransform масштабирует их на экран.
let VW = W;
let VH = H;

window.addEventListener("resize", () => {
  W = canvas.width = window.innerWidth;
  H = canvas.height = window.innerHeight;
  VW = W / zoom;
  VH = H / zoom;
});
