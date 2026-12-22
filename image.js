function estimateCanvas(data) {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            const ink = '#171717', orange = '#f5a623';
            const font = (size, weight) => { ctx.font = weight + ' ' + size + 'px Montserrat, Arial, sans-serif'; };
            const ops = [];
            function label(str, x, y, size, weight = 400, color = ink, align = 'left') {
                ops.push(() => {
                    font(size, weight);
                    ctx.fillStyle = color;
                    ctx.textAlign = align;
                    ctx.fillText(str, x, y);
                });
            }
            function box(x, y, width, height, color) {
                ops.push(() => {
                    ctx.fillStyle = color;
                    ctx.fillRect(x, y, width, height);
                });
            }
            let y = 196;
            function paragraph(str, x, width, size = 19) {
                font(size, 400);
                let line = '';
                function flush() {
                    label(line, x, y, size);
                    y += size + 6;
                    line = '';
                }
                for (const word of str.split(/\s+/)) {
                    if (line && ctx.measureText(line + ' ' + word).width > width) flush();
                    if (line) line += ' ';
                    for (const c of word) {
                        if (ctx.measureText(line + c).width > width) flush();
                        line += c;
                    }
                }
                if (line) flush();
            }
            box(0, 0, 540, 158, ink);
            if (brandLogo.naturalWidth) {
                const w = 128 * brandLogo.naturalWidth / brandLogo.naturalHeight;
                ops.push(() => ctx.drawImage(brandLogo, 24, 15, w, 128));
            } else {
                label('PYRÉNÉES', 24, 67, 19, 700, '#fff');
                label('AUTO CLEAN', 24, 91, 17, 700, '#fff');
                label('& SERVICES', 24, 113, 15, 700, orange);
            }
            box(164, 24, 1, 110, '#484848');
            label(data.date+'   /   '+data.ref, 188, 40, 14, 400, '#ddd');
            label(data.title, 188, 78, 26, 700, '#fff');
            label('Total estimé', 188, 125, 18, 400, '#fff');
            font(36, 700);
            const amountSize = Math.min(36, 36 * 193 / ctx.measureText(data.total).width);
            label(data.total, 514, 126, amountSize, 700, orange, 'right');
            box(0, 158, 540, 4, orange);
            if(data.off){
                const was=euro(data.initial);
                font(18,700);
                const len=ctx.measureText(was).width;
                label(was,26,y,18,700,'#686868');
                box(25,y-7,len+3,2,'#686868');
                label('Économie de '+euro(data.off),514,y,18,700,'#a04d00','right');
                y+=36;
            }
            for (const line of data.details) paragraph(line, 26, 488);
            if (data.details.length) y += 14;
            for (const [name, amount] of data.rows) {
                label(amount, 514, y, Math.min(20, 20*145/ctx.measureText(amount).width), 700, ink, 'right');
                paragraph(name, 26, 323, 20);
                box(26, y - 14, 488, 1, '#dedede');
                y += 14;
            }
            if (data.included.length) {
                y += 7;
                label('Prestations incluses', 26, y, 22, 700);
                y += 34;
                for (const item of data.included) {
                    box(27, y - 12, 8, 8, orange);
                    paragraph(item, 48, 466);
                    y += 7;
                }
            }
            y += 5;
            const qr=qrcode(0,'M');
            qr.addData(config.booking);
            qr.make();
            const n=qr.getModuleCount(),cell=Math.floor(136/(n+8)), side=cell*(n+8);
            box(0,y,540,164,'#f5f5f5');
            const left=450-Math.floor(side/2),top=y+80-Math.floor(side/2);
            box(left,top,side,side,'white');
            for(let i=0;i<n;i++)for(let j=0;j<n;j++)
              if(qr.isDark(i,j))box(left+(j+4)*cell,top+(i+4)*cell,cell,cell,'#000');
            label('Estimation indicative',26,y+32,18,700);
            label(config.phone,26,y+63,18,700);
            font(16,400);
            label(config.email,26,y+90,Math.min(16,16*338/ctx.measureText(config.email).width));
            label('Réserver sur Barty  →',26,y+132,17,700,'#995100');
            const height=y+164;
            if (height > 4096) throw new Error('Récapitulatif trop long');
            const scale = height > 2048 ? 1 : 2;
            canvas.width = 540 * scale;
            canvas.height = height * scale;
            ctx.scale(scale, scale);
            ctx.fillStyle = '#fff';
            ctx.fillRect(0, 0, 540, height);
            ops.forEach(draw => draw());
            return canvas;
        }

        const recap = document.getElementById('recap');
        const preview = document.getElementById('recapImage');
        const saveImage = document.getElementById('saveImage');
        const shareImage = document.getElementById('shareImage');
        const recapText = document.getElementById('recapText');
        const hint = document.getElementById('recapHint');
        let currentImage;

        const brandLogo = document.getElementById('brandLogo');
        let renderId = 0;
        async function showEstimate() {
            if(!valid())return;
            const id = ++renderId;
            const data = clientEstimate();
            recapText.textContent=summaryText(data);
            saveImage.download=fileName(data);
            prepareMessage(data);
            recapText.hidden = false;
            preview.hidden = shareImage.hidden = saveImage.hidden = true;
            hint.textContent = '';
            recap.showModal();
            recap.scrollTop = 0;
            try {
                // Mesurer le texte seulement après chargement des deux graisses.
                const assets = [
                    document.fonts?.load('400 19px Montserrat'),
                    document.fonts?.load('700 26px Montserrat'),
                    brandLogo.decode?.()
                ];
                await Promise.race([
                    Promise.allSettled(assets),
                    new Promise(resolve => setTimeout(resolve, 3000))
                ]);
                if (id !== renderId || !recap.open) return;
                const url = estimateCanvas(data).toDataURL('image/png');
                if (!url.startsWith('data:image/png;base64,')) throw new Error('PNG indisponible');
                preview.src = saveImage.href = url;
                preview.hidden = saveImage.hidden = false;
                recapText.hidden = true;
                hint.textContent = 'Appui long sur l’image pour l’enregistrer ou la partager.';
                if (navigator.share && navigator.canShare && window.File) {
                    const bytes = Uint8Array.from(atob(url.split(',')[1]), c => c.charCodeAt(0));
                    currentImage = new File([bytes], saveImage.download, {type:'image/png'});
                    shareImage.hidden = !navigator.canShare({files:[currentImage]});
                }
            } catch (error) {
                console.warn(error);
            }
        }
        preview.onerror = () => {
            preview.hidden = saveImage.hidden = shareImage.hidden = true;
            recapText.hidden = false;
            hint.textContent = '';
        };
        shareImage.onclick = async () => {
            try {
                await navigator.share({files:[currentImage],text:$('message').value});
            } catch (error) {
                if (error.name !== 'AbortError') hint.textContent = 'Partage indisponible. Enregistre l’image ou fais un appui long dessus.';
            }
        };
        recap.onclose = () => {
            renderId++;
            currentImage = null;
            preview.removeAttribute('src');
            saveImage.removeAttribute('href');
            recapText.textContent = '';
        };
