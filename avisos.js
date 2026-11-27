// ============================================================
// AVISOS DEL ADMIN (popup en el panel del emprendedor)
// Se carga en dashboard.html ANTES de dashboard.js. dashboard.js ya llama a
// mostrarAvisosPendientes(id) al entrar y cuando llega un INSERT en tiempo real.
// El modal se arma acá mismo (no depende del HTML del dashboard).
// Tabla: avisos_admin (ver avisos.sql).
// ============================================================
var avisosCola = [];
var avisoActual = null;
var avisosModalListo = false;

function avisosInyectarModal() {
    if (avisosModalListo) return;
    avisosModalListo = true;

    const style = document.createElement('style');
    style.textContent = `
        #aviso-admin-overlay { position: fixed; inset: 0; z-index: 90; display: flex; align-items: center; justify-content: center; padding: 1rem;
            background: rgba(2,6,23,.82); opacity: 0; visibility: hidden; transition: opacity .25s ease, visibility 0s linear .25s; }
        #aviso-admin-overlay.abierto { opacity: 1; visibility: visible; transition: opacity .25s ease, visibility 0s linear 0s; }
        #aviso-admin-panel { background: #fff; width: 100%; max-width: 24rem; border-radius: 28px; overflow: hidden; position: relative;
            box-shadow: 0 30px 80px -20px rgba(0,0,0,.45); transform: translateY(22px) scale(.96); opacity: 0;
            transition: transform .34s cubic-bezier(.16,1,.3,1), opacity .26s ease-out; max-height: 88vh; display: flex; flex-direction: column; }
        #aviso-admin-overlay.abierto #aviso-admin-panel { transform: none; opacity: 1; }
        #aviso-admin-panel .av-franja { height: 6px; background: linear-gradient(90deg,#1e40af,#3b82f6,#1e40af); flex-shrink: 0; }
        #aviso-admin-panel .av-cuerpo { padding: 2rem 1.75rem 1.75rem; text-align: center; overflow-y: auto; }
        #aviso-admin-panel .av-icono { width: 4rem; height: 4rem; margin: 0 auto 1.1rem; border-radius: 1rem; display: flex; align-items: center; justify-content: center;
            background: linear-gradient(135deg,#eff6ff,#dbeafe); color: #1e40af; }
        #aviso-admin-panel .av-etiqueta { font-size: 10px; font-weight: 900; letter-spacing: .2em; text-transform: uppercase; color: #1e40af; margin-bottom: .5rem; }
        #aviso-admin-panel .av-titulo { font-size: 1.35rem; font-weight: 800; color: #0f172a; letter-spacing: -.01em; margin: 0 0 .6rem; line-height: 1.2; word-break: break-word; }
        #aviso-admin-panel .av-mensaje { font-size: .9rem; color: #64748b; line-height: 1.55; margin: 0 0 1.5rem; white-space: pre-line; word-break: break-word; text-align: left; }
        #aviso-admin-panel .av-btn { display: block; width: 100%; padding: 1rem; border: 0; border-radius: 1rem; cursor: pointer; text-decoration: none;
            font-weight: 900; font-size: .72rem; letter-spacing: .1em; text-transform: uppercase; transition: transform .15s, background .15s; }
        #aviso-admin-panel .av-btn:active { transform: scale(.97); }
        #aviso-admin-panel .av-btn-ok { background: #0b0c10; color: #fff; }
        #aviso-admin-panel .av-btn-ok:hover { background: #1e40af; }
        #aviso-admin-panel .av-btn-link { background: #eff6ff; color: #1e40af; margin-bottom: .6rem; }
        #aviso-admin-panel .av-btn-link:hover { background: #dbeafe; }
        #aviso-admin-panel .av-contador { font-size: 11px; font-weight: 700; color: #94a3b8; margin-top: .9rem; }
        @media (prefers-reduced-motion: reduce) { #aviso-admin-overlay, #aviso-admin-panel { transition-duration: .01ms !important; } }
    `;
    document.head.appendChild(style);

    const overlay = document.createElement('div');
    overlay.id = 'aviso-admin-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.innerHTML = `
        <div id="aviso-admin-panel">
            <div class="av-franja"></div>
            <div class="av-cuerpo">
                <div class="av-icono">
                    <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/></svg>
                </div>
                <p class="av-etiqueta">Aviso de Dropea</p>
                <h2 class="av-titulo" id="aviso-admin-titulo"></h2>
                <p class="av-mensaje" id="aviso-admin-mensaje"></p>
                <a class="av-btn av-btn-link" id="aviso-admin-link" target="_blank" rel="noopener" style="display:none"></a>
                <button type="button" class="av-btn av-btn-ok" id="aviso-admin-ok">Entendido</button>
                <p class="av-contador" id="aviso-admin-contador" style="display:none"></p>
            </div>
        </div>`;
    document.body.appendChild(overlay);
    document.getElementById('aviso-admin-ok').addEventListener('click', cerrarAvisoAdmin);
    document.getElementById('aviso-admin-link').addEventListener('click', (ev) => {
        const destino = avisoActual && avisosDestinoPanel(avisoActual.boton_url);
        if (!destino) return;             // link externo: abre en pestaña nueva y el aviso sigue
        ev.preventDefault();
        cerrarAvisoAdmin();               // lo marca como leído y cierra
        avisosIrAlPanel(destino);
    });
}

// Destinos internos: "panel:<seccion>" o "panel:<seccion>#<id-del-elemento>"
function avisosDestinoPanel(u) {
    const m = /^panel:([a-z-]+)(?:#([\w-]+))?$/.exec(u || '');
    return m ? { seccion: m[1], elemento: m[2] || '' } : null;
}

function avisosIrAlPanel(destino) {
    if (typeof mostrarSeccion === 'function') mostrarSeccion(destino.seccion);
    if (typeof cerrarSidebarMobile === 'function') { try { cerrarSidebarMobile(); } catch (e) {} }
    window.scrollTo(0, 0);
    if (!destino.elemento) return;
    setTimeout(() => {
        const el = document.getElementById(destino.elemento);
        if (!el) return;
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        el.style.transition = 'box-shadow .4s ease';
        el.style.boxShadow = '0 0 0 3px #3b82f6';
        setTimeout(() => { el.style.boxShadow = ''; }, 2200);
    }, 150);
}

function avisosUrlSegura(u) {
    if (avisosDestinoPanel(u)) return u;
    try { const url = new URL(u); return (url.protocol === 'https:' || url.protocol === 'http:') ? url.href : ''; }
    catch (e) { return ''; }
}

function renderAvisoAdmin() {
    const a = avisoActual;
    if (!a) return;
    document.getElementById('aviso-admin-titulo').textContent = a.titulo || 'Aviso';
    document.getElementById('aviso-admin-mensaje').textContent = a.mensaje || '';

    const link = document.getElementById('aviso-admin-link');
    const href = avisosUrlSegura(a.boton_url);
    if (href && a.boton_texto) {
        const esPanel = !!avisosDestinoPanel(href);
        link.href = esPanel ? '#' : href;
        if (esPanel) link.removeAttribute('target'); else link.target = '_blank';
        link.textContent = a.boton_texto;
        link.style.display = 'block';
    } else {
        link.style.display = 'none';
    }

    const cont = document.getElementById('aviso-admin-contador');
    if (avisosCola.length > 0) {
        cont.textContent = `${avisosCola.length} aviso${avisosCola.length === 1 ? '' : 's'} más`;
        cont.style.display = 'block';
    } else {
        cont.style.display = 'none';
    }
}

function abrirAvisoAdmin(aviso) {
    avisosInyectarModal();
    avisoActual = aviso;
    renderAvisoAdmin();
    document.getElementById('aviso-admin-overlay').classList.add('abierto');
    document.body.classList.add('overflow-hidden');
}

async function cerrarAvisoAdmin() {
    const cerrado = avisoActual;
    avisoActual = null;
    if (cerrado) {
        // Se marca como leído al cerrarlo (si falla, vuelve a aparecer en el próximo ingreso).
        const { error } = await supabase.from('avisos_admin')
            .update({ leido: true, leido_en: new Date().toISOString() })
            .eq('id', cerrado.id);
        if (error) console.error('No se pudo marcar el aviso como leído:', error);
    }
    const siguiente = avisosCola.shift();
    if (siguiente) {
        abrirAvisoAdmin(siguiente);
    } else {
        document.getElementById('aviso-admin-overlay').classList.remove('abierto');
        document.body.classList.remove('overflow-hidden');
    }
}

// Trae los avisos sin leer de este emprendedor y los muestra de a uno.
async function mostrarAvisosPendientes(emprendedorId) {
    // Si los Términos están a la vista, no se superpone: aparece en el próximo ingreso.
    const terminos = document.getElementById('modal-terminos');
    if (terminos && !terminos.classList.contains('hidden')) return;

    const { data, error } = await supabase.from('avisos_admin')
        .select('id, titulo, mensaje, boton_texto, boton_url, created_at')
        .eq('emprendedor_id', emprendedorId)
        .eq('leido', false)
        .order('created_at', { ascending: true });
    if (error) { console.error('Error cargando avisos:', error); return; }

    // Evita duplicar los que ya están en pantalla o en cola (llegan por tiempo real y por la carga inicial).
    const vistos = new Set(avisosCola.map(a => a.id));
    if (avisoActual) vistos.add(avisoActual.id);
    const nuevos = (data || []).filter(a => !vistos.has(a.id));
    if (nuevos.length === 0) return;

    if (avisoActual) {            // ya hay uno abierto: se encolan
        avisosCola.push(...nuevos);
        renderAvisoAdmin();
    } else {
        const [primero, ...resto] = nuevos;
        avisosCola = resto;
        abrirAvisoAdmin(primero);
    }
}