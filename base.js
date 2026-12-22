const originalCities = {
            "Moustajon": 0, "Bagnères-de-Luchon": 0, "Luchon": 0, "Saint-Aventin": 0, "Trébons-de-Luchon": 0,
            "Cazarilh-Laspènes": 0, "Montauban-de-Luchon": 0, "Juzet-de-Luchon": 0, "Montauban": 0,
            "Antignac": 10, "Salles-et-Pratviel": 10, "Garin": 10, "Oô": 10, "Cier-de-Luchon": 10,
            "Artigue": 10, "Gouaux-de-Luchon": 10, "Billière": 10, "Castillon-de-Larboust": 10,
            "Cazaux-de-Larboust": 10, "Cathervielle": 10, "Poubeau": 10, "Benque-Dessous-et-Dessus": 10,
            "Saccourvielle": 10, "Saint-Paul-d'Oueil": 10, "Mayrègne": 10, "Cirès": 10, "Caubous": 10,
            "Bordes-de-Rivière": 10, "Buran": 10,
            "Cierp-Gaud": 20, "Marignac": 20, "Signac": 20, "Burgalays": 20, "Bachas": 20,
            "Baren": 20, "Cazaux-Layrisse": 20, "Lège": 20, "Guran": 20, "Esténos": 20,
            "Chaum": 20, "Fronsac": 20, "Beauchalot": 20, "Fos": 20, "Melles": 20,
            "Saint-Béat": 30, "Saint-Béat-Lez": 30, "Arlos": 30, "Marignac-Laspeyres": 30,
            "Loures-Barousse": 30, "Barbazan": 30, "Cier-de-Rivière": 30, "Galié": 30,
            "Luscan": 30, "Bertren": 30, "Izaourt": 30, "Anla": 30, "Valcabrère": 30,
            "Saint-Bertrand-de-Comminges": 30, "Labroquère": 30, "Seilhan": 30, "Gourdan-Polignan": 30
        };

        function showToast(message) {
            const toast = document.getElementById('toast');
            toast.innerText = message;
            toast.style.display = 'block';
            setTimeout(() => { toast.style.display = 'none'; }, 2500);
        }

        function toggleTable() {
            const table = document.getElementById('detailsTable');
            const btn = document.getElementById('toggleTableBtn');
            if (table.classList.contains('show')) {
                table.classList.remove('show');
                btn.innerText = "Afficher le détail complet v";
            } else {
                table.classList.add('show');
                btn.innerText = "Masquer le détail complet ^";
            }
        }

        const $=id=>document.getElementById(id);
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'');
const num=v=>Math.max(0,Number(v)||0);
const round=v=>Math.round((v+Number.EPSILON)*100)/100;
const euro=v=>v.toLocaleString('fr-FR',{style:'currency',currency:'EUR',minimumFractionDigits:Number.isInteger(v)?0:2,maximumFractionDigits:2});
const duration=m=>m<60?m+' min':Math.floor(m/60)+' h'+(m%60?' '+String(m%60).padStart(2,'0'):'');
