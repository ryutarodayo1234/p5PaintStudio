// Global variables
let canvas;
const layers = [];
const layerTextures = [null, null, null, null];

// ★ 新機能: 表示サイズと書き出しサイズを分離
const EXPORT_SIZE = 1500;

// p5.jsの定数を使う変数はsetup()内で初期化します
let BLEND_MODES;
let layerProperties;

let activeLayerIndex = 0;
let currentTool = 'pen';
let brushColor = '#FFFFFF';
let brushSize = 10;
let brushOpacity = 100;
let imagePenTexture = null;

function setup() {
    // 表示用のキャンバスは画面サイズに合わせる
    const container = document.getElementById('canvas-container');
    const canvasSize = Math.min(container.offsetWidth, container.offsetHeight) * 0.95;
    canvas = createCanvas(canvasSize, canvasSize);
    canvas.parent('canvas-container');
    
    BLEND_MODES = {
        'BLEND': BLEND,
        'MULTIPLY': MULTIPLY,
        'HARD_LIGHT': HARD_LIGHT,
    };

    layerProperties = [
        { blendMode: BLEND },
        { blendMode: BLEND },
        { blendMode: BLEND },
        { blendMode: BLEND },
    ];

    // 内部的な描画レイヤーは高解像度(3000x3000)で作成
    for (let i = 0; i < 4; i++) {
        layers.push(createGraphics(EXPORT_SIZE, EXPORT_SIZE));
    }

    setupUIEventListeners();
    strokeCap(ROUND);
    strokeJoin(ROUND);
}

function draw() {
    drawCheckerboard();
    
    // 高解像度レイヤーを、表示用キャンバスに縮小して描画
    for (let i = 0; i < 4; i++) {
        if (layerTextures[i]) {
            push();
            blendMode(BLEND);
            tint(255, 128);
            for (let x = 0; x < width; x += layerTextures[i].width) {
                for (let y = 0; y < height; y += layerTextures[i].height) {
                    image(layerTextures[i], x, y);
                }
            }
            pop();
        }

        blendMode(layerProperties[i].blendMode);
        image(layers[i], 0, 0, width, height); // 縮小して表示
    }
    blendMode(BLEND);
}

function mouseDragged() {
    if (mouseX >= 0 && mouseX <= width && mouseY >= 0 && mouseY <= height) {
        // ★ 新機能: マウス座標とブラシサイズを表示サイズから描画サイズへ拡大
        const scaleFactor = EXPORT_SIZE / width;
        const scaledMouseX = mouseX * scaleFactor;
        const scaledMouseY = mouseY * scaleFactor;
        const scaledPMouseX = pmouseX * scaleFactor;
        const scaledPMouseY = pmouseY * scaleFactor;
        const scaledBrushSize = brushSize * scaleFactor;
        const scaledImgSize = brushSize * scaleFactor;

        const activeLayer = layers[activeLayerIndex];
        
        if (currentTool === 'pen') {
            const c = color(brushColor);
            c.setAlpha(map(brushOpacity, 0, 100, 0, 255));
            activeLayer.stroke(c);
            activeLayer.strokeWeight(scaledBrushSize);
            activeLayer.line(scaledPMouseX, scaledPMouseY, scaledMouseX, scaledMouseY);
        } else if (currentTool === 'eraser') {
            activeLayer.erase();
            activeLayer.strokeWeight(scaledBrushSize);
            activeLayer.line(scaledPMouseX, scaledPMouseY, scaledMouseX, scaledMouseY);
            activeLayer.noErase();
        } else if (currentTool === 'image') {
            if (imagePenTexture) {
                activeLayer.push();
                activeLayer.tint(255, map(brushOpacity, 0, 100, 0, 255));
                activeLayer.imageMode(CENTER);
                activeLayer.image(imagePenTexture, scaledMouseX, scaledMouseY, scaledImgSize, scaledImgSize);
                activeLayer.pop();
            }
        }
    }
}

function mousePressed() {
    mouseDragged();
}

function drawCheckerboard() {
    background(125);
    noStroke();
    const checkerSize = 20;
    for (let i = 0; i < width; i += checkerSize) {
        for (let j = 0; j < height; j += checkerSize) {
            if ((i / checkerSize + j / checkerSize) % 2 === 0) {
                fill(200);
            } else {
                fill(150);
            }
            rect(i, j, checkerSize, checkerSize);
        }
    }
}

function handleFile(file, callback) {
    if (file.type.startsWith('image/')) {
        loadImage(URL.createObjectURL(file), callback);
    }
}

function setupUIEventListeners() {
    const colorPicker = document.getElementById('color-picker');
    const sizeSlider = document.getElementById('size-slider');
    const opacitySlider = document.getElementById('opacity-slider');
    const sizeValue = document.getElementById('size-value');
    const opacityValue = document.getElementById('opacity-value');
    const exportBtn = document.getElementById('export-btn');
    const layerSelector = document.getElementById('layer-selector');
    const toolSelector = document.getElementById('tool-selector');
    const blendModeSelector = document.getElementById('blend-mode-selector');
    const imagePenUpload = document.getElementById('image-pen-upload');
    const textureUpload = document.getElementById('texture-upload');
    const clearTextureBtn = document.getElementById('clear-texture-btn');
    
    colorPicker.addEventListener('input', (e) => brushColor = e.target.value);
    
    sizeSlider.addEventListener('input', (e) => {
        brushSize = e.target.value;
        sizeValue.textContent = brushSize;
    });
    
    opacitySlider.addEventListener('input', (e) => {
        brushOpacity = e.target.value;
        opacityValue.textContent = brushOpacity;
    });
    
    exportBtn.addEventListener('click', exportImage);

    layerSelector.addEventListener('click', (e) => {
        if (e.target.classList.contains('layer-btn')) {
            activeLayerIndex = parseInt(e.target.dataset.layer, 10);
            document.querySelectorAll('.layer-btn').forEach(btn => btn.classList.remove('active-layer'));
            e.target.classList.add('active-layer');
            const currentBlendMode = layerProperties[activeLayerIndex].blendMode;
            const modeString = Object.keys(BLEND_MODES).find(key => BLEND_MODES[key] === currentBlendMode);
            blendModeSelector.value = modeString;
        }
    });

    toolSelector.addEventListener('click', (e) => {
        if (e.target.classList.contains('tool-btn')) {
            currentTool = e.target.dataset.tool;
            document.querySelectorAll('.tool-btn').forEach(btn => btn.classList.remove('active-tool'));
            e.target.classList.add('active-tool');
        }
    });

    blendModeSelector.addEventListener('change', (e) => {
        const selectedModeString = e.target.value;
        layerProperties[activeLayerIndex].blendMode = BLEND_MODES[selectedModeString];
    });

    imagePenUpload.addEventListener('change', (e) => {
        handleFile(e.target.files[0], (img) => { imagePenTexture = img; });
    });

    textureUpload.addEventListener('change', (e) => {
        handleFile(e.target.files[0], (img) => { layerTextures[activeLayerIndex] = img; });
    });

    clearTextureBtn.addEventListener('click', () => { layerTextures[activeLayerIndex] = null; });
}

function exportImage() {
    // 書き出し用の高解像度バッファを作成
    const exportGraphics = createGraphics(EXPORT_SIZE, EXPORT_SIZE);
    
    // ★ 変更点: 背景の市松模様を描画しない（=透明にする）
    // exportGraphics.background(125); ... 以下の市松模様の描画コードをすべて削除

    // レイヤーとテクスチャを合成
    for (let i = 0; i < 4; i++) {
        if (layerTextures[i]) {
            exportGraphics.push();
            exportGraphics.blendMode(BLEND);
            exportGraphics.tint(255, 128);
            for (let x = 0; x < EXPORT_SIZE; x += layerTextures[i].width) {
                for (let y = 0; y < EXPORT_SIZE; y += layerTextures[i].height) {
                    exportGraphics.image(layerTextures[i], x, y);
                }
            }
            exportGraphics.pop();
        }
        exportGraphics.blendMode(layerProperties[i].blendMode);
        exportGraphics.image(layers[i], 0, 0);
    }
    
    save(exportGraphics, 'my_illustration.png');
}

// ★ 変更点: 表示キャンバスのみリサイズ
function windowResized() {
    const container = document.getElementById('canvas-container');
    const canvasSize = Math.min(container.offsetWidth, container.offsetHeight) * 0.95;
    resizeCanvas(canvasSize, canvasSize);
    // 内部レイヤーのリサイズは行わない
}