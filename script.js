const fontsData = [
    {
        name: "21063.otf",
        fontFamily: "CustomFont21063",
        defaultText: "Aa"
    },
    {
        name: "20552.otf",
        fontFamily: "CustomFont20552",
        defaultText: "Aa"
    }
];

let currentIndex = 0;
let currentHue = 0;
let currentBrightness = 100;
let currentAlignment = 'center';

const fontPreview = document.getElementById('fontPreview');
const fontName = document.getElementById('fontName');
const textInput = document.getElementById('textInput');
const sizeSlider = document.getElementById('sizeSlider');
const sizeLabel = document.getElementById('sizeLabel');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const applyBtn = document.getElementById('applyBtn');
const alignButtons = document.querySelectorAll('.align-btn');

const paletteBtn = document.getElementById('paletteBtn');
const colorPanel = document.getElementById('colorPanel');
const colorSlider = document.getElementById('colorSlider');
const brightnessSlider = document.getElementById('brightnessSlider');
const brightLabel = document.getElementById('brightLabel');
const indicator = document.getElementById('indicator');

function updateSlider(index) {
    const currentFont = fontsData[index];
    fontName.textContent = currentFont.name;
    fontPreview.style.fontFamily = currentFont.fontFamily;
    
    if (textInput.value.trim() === "") {
        fontPreview.textContent = currentFont.defaultText;
    } else {
        fontPreview.textContent = textInput.value;
    }
}

function updateTextColor() {
    const hslColor = `hsl(${currentHue}, 100%, ${currentBrightness}%)`;
    fontPreview.style.color = hslColor;
    indicator.style.backgroundColor = hslColor;
    brightnessSlider.style.background = `linear-gradient(to right, #000000, hsl(${currentHue}, 100%, 50%), #ffffff)`;
}

paletteBtn.addEventListener('click', () => {
    paletteBtn.classList.toggle('active');
    colorPanel.classList.toggle('open');
});

colorSlider.addEventListener('input', (e) => {
    currentHue = e.target.value;
    updateTextColor();
});

brightnessSlider.addEventListener('input', (e) => {
    currentBrightness = e.target.value;
    brightLabel.textContent = `${currentBrightness}%`;
    updateTextColor();
});

sizeSlider.addEventListener('input', (e) => {
    const currentSize = e.target.value;
    fontPreview.style.fontSize = `${currentSize}px`;
    sizeLabel.textContent = `${currentSize}px`;
});

textInput.addEventListener('input', () => {
    updateSlider(currentIndex);
});

alignButtons.forEach(button => {
    button.addEventListener('click', () => {
        alignButtons.forEach(btn => btn.classList.remove('active'));
        button.classList.add('active'); // Исправлена странная ошибка с add_middleware
        currentAlignment = button.getAttribute('data-align');
        fontPreview.style.textAlign = currentAlignment;
    });
});

prevBtn.addEventListener('click', () => {
    currentIndex = (currentIndex === 0) ? fontsData.length - 1 : currentIndex - 1;
    updateSlider(currentIndex);
});

nextBtn.addEventListener('click', () => {
    currentIndex = (currentIndex === fontsData.length - 1) ? 0 : currentIndex + 1;
    updateSlider(currentIndex);
});

// ТОЧНАЯ ГЕНЕРАЦИЯ ОДИН В ОДИН КАК НА ПРЕВЬЮ С УЧЕТОМ ДИНАМИЧЕСКОЙ ВЫСОТЫ И РАМОК
applyBtn.addEventListener('click', () => {
    const textToRender = fontPreview.textContent;
    const activeFont = fontsData[currentIndex];
    const userSize = parseInt(sizeSlider.value);
    
    const scaleFactor = 5; 
    const basePadding = 35; // Твоя рамка-пустота в 35px
    const canvasPadding = basePadding * scaleFactor; // 175px на холсте

    // Получаем реальную CSS-ширину блока превью, чтобы текст переносился ровно в тех же местах
    const previewRect = fontPreview.getBoundingClientRect();
    const computedStyle = window.getComputedStyle(fontPreview);
    
    // Вычисляем чистую ширину текстовой зоны (без учета внутренних паддингов CSS)
    const paddingLeft = parseFloat(computedStyle.paddingLeft) || 0;
    const paddingRight = parseFloat(computedStyle.paddingRight) || 0;
    const previewTextWidth = previewRect.width - paddingLeft - paddingRight;

    document.fonts.ready.then(() => {
        // Создаем временный контекст для точного расчета строк по ширине превью
        const testCanvas = document.createElement('canvas');
        const testCtx = testCanvas.getContext('2d');
        const fontSize = userSize * scaleFactor;
        testCtx.font = `${fontSize}px "${activeFont.fontFamily}"`;

        // Максимальная ширина строки для текста на холсте (пропорционально экрану)
        const maxCanvasTextWidth = previewTextWidth * scaleFactor;

        // Разбиваем текст на строки точно так же, как это делает браузер в блоке
        const words = textToRender.split(' ');
        const lines = [];
        let currentLine = '';

        for (let i = 0; i < words.length; i++) {
            let testLine = currentLine + words[i] + ' ';
            let metrics = testCtx.measureText(testLine);

            if (metrics.width > maxCanvasTextWidth && i > 0) {
                lines.push(currentLine.trim());
                currentLine = words[i] + ' ';
            } else {
                currentLine = testLine;
            }
        }
        lines.push(currentLine.trim());

        // Расчет высоты
        const lineHeightRatio = 1.3; 
        const lineHeight = fontSize * lineHeightRatio;
        const totalTextHeight = lines.length * lineHeight;

        // Создаем финальный холст:
        // Ширина = ширина текста на экране + рамки по 35px (х5) с двух сторон
        // Высота = получившаяся высота всех строк + рамки по 35px (х5) сверху и снизу
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');

        canvas.width = maxCanvasTextWidth + (canvasPadding * 2);
        canvas.height = totalTextHeight + (canvasPadding * 2);

        // Настройки шрифта для нового холста
        ctx.font = `${fontSize}px "${activeFont.fontFamily}"`;
        ctx.fillStyle = `hsl(${currentHue}, 100%, ${currentBrightness}%)`;
        ctx.textBaseline = 'top'; 

        // Выравнивание строго по выбранной кнопке
        let xPos = canvasPadding;
        if (currentAlignment === 'center') {
            ctx.textAlign = 'center';
            xPos = canvas.width / 2;
        } else if (currentAlignment === 'right') {
            ctx.textAlign = 'right';
            xPos = canvas.width - canvasPadding;
        } else {
            ctx.textAlign = 'left';
        }

        // Рисуем строки сверху вниз, начиная от верхнего отступа рамки
        let yPos = canvasPadding;
        lines.forEach(line => {
            ctx.fillText(line, xPos, yPos);
            yPos += lineHeight;
        });

        // Вызов модального окна для скачивания без утечек памяти
        const downloadModal = document.getElementById('downloadModal');
        const confirmDownloadBtn = document.getElementById('confirmDownloadBtn');
        const closeModalBtn = document.getElementById('closeModalBtn');

        canvas.toBlob((blob) => {
            if (!blob) return;

            if (confirmDownloadBtn.dataset.url) {
                URL.revokeObjectURL(confirmDownloadBtn.dataset.url);
            }

            const blobUrl = URL.createObjectURL(blob);
            
            confirmDownloadBtn.href = blobUrl;
            confirmDownloadBtn.download = `font_${Date.now()}.png`;
            confirmDownloadBtn.dataset.url = blobUrl;

            downloadModal.style.display = 'flex';

            closeModalBtn.onclick = () => {
                downloadModal.style.display = 'none';
            };
        }, 'image/png');
    });
});

// Инициализация при старте
updateSlider(currentIndex);
updateTextColor();