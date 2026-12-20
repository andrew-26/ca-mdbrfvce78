# Normalización del texto (ya pasado por say() del juego) para la voz neuronal.
import re

U = ['cero','uno','dos','tres','cuatro','cinco','seis','siete','ocho','nueve','diez','once','doce','trece','catorce','quince',
     'dieciséis','diecisiete','dieciocho','diecinueve','veinte','veintiuno','veintidós','veintitrés','veinticuatro','veinticinco',
     'veintiséis','veintisiete','veintiocho','veintinueve']
T = {3:'treinta',4:'cuarenta',5:'cincuenta',6:'sesenta',7:'setenta',8:'ochenta',9:'noventa'}
C = {1:'ciento',2:'doscientos',3:'trescientos',4:'cuatrocientos',5:'quinientos',6:'seiscientos',7:'setecientos',8:'ochocientos',9:'novecientos'}

def _lt1000(n):
    if n < 30: return U[n]
    if n < 100:
        t, u = divmod(n, 10); return T[t] + ('' if u == 0 else ' y ' + U[u])
    if n == 100: return 'cien'
    c, r = divmod(n, 100); return C[c] + ('' if r == 0 else ' ' + _lt1000(r))

def card(n):
    n = int(n)
    if n < 1000: return _lt1000(n)
    if n < 1000000:
        m, r = divmod(n, 1000)
        h = 'mil' if m == 1 else apoc(_lt1000(m)) + ' mil'
        return h + ('' if r == 0 else ' ' + _lt1000(r))
    m, r = divmod(n, 1000000)
    h = 'un millón' if m == 1 else apoc(card(m)) + ' millones'
    return h + ('' if r == 0 else ' ' + card(r))

def apoc(s):
    s = re.sub(r'veintiuno$', 'veintiún', s); return re.sub(r'\buno$', 'un', s)

def fem(s):
    s = re.sub(r'veintiuno$', 'veintiuna', s); s = re.sub(r'\buno$', 'una', s)
    s = re.sub(r'veintiún mil', 'veintiuna mil', s); s = re.sub(r'\bun mil\b', 'una mil', s)
    return re.sub(r'ientos\b', 'ientas', s)

ORDM = ['', 'primero','segundo','tercero','cuarto','quinto','sexto','séptimo','octavo','noveno','décimo']
ROM = {'I':1,'II':2,'III':3,'IV':4,'V':5,'VI':6,'VII':7,'VIII':8,'IX':9,'X':10,'XI':11,'XII':12,'XIII':13,'XIV':14,'XV':15,'XIX':19,'XX':20,'XXI':21}
MES = {'ene':'enero','feb':'febrero','mar':'marzo','abr':'abril','may':'mayo','jun':'junio','jul':'julio','ago':'agosto','sep':'septiembre','oct':'octubre','nov':'noviembre','dic':'diciembre'}
MESN = ['', 'enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre']

# Siglas: cómo se dicen (lo más útil para estudiar: desarrollar si es corto, deletrear si se deletrea)
ACR = {
 'RETA':'Reta','CGPJ':'ce ge pe jota','AT':'accidente de trabajo','EP':'enfermedad profesional','RDL':'real decreto ley','SEA':'sistema especial agrario',
 'FOGASA':'Fogasa','BOE':'Boe','LOTC':'ley orgánica del Tribunal Constitucional','ISM':'Instituto Social de la Marina','IPREM':'Iprem','OM':'orden ministerial',
 'PJC':'pe jota ce','FP':'formación profesional','MEI':'eme e i','SETA':'Seta','IP':'incapacidad permanente','ERE':'ere','INSS':'Instituto Nacional de la Seguridad Social',
 'LETA':'Leta','ILP':'iniciativa legislativa popular','TAS':'te a ese','SEPE':'Sepe','PGE':'presupuestos generales del Estado','INP':'Instituto Nacional de Previsión',
 'URE':'unidad de recaudación ejecutiva','RED':'red','MUFACE':'Muface','REMC':'régimen especial de la minería del carbón','LOREG':'Loreg','FFAA':'fuerzas armadas',
 'TRADE':'trade','TREBEP':'Trebep','SOVI':'Sovi','SOE':'seguro obligatorio de enfermedad','STC':'sentencia del Tribunal Constitucional',
 'LPGE':'ley de presupuestos generales del Estado','MUGEJU':'Mugeju','RGRSS':'reglamento general de recaudación','DG':'director general',
 'CCC':'código cuenta de cotización','IMS':'incapacidad, muerte y supervivencia','ISFAS':'Isfas','NUSS':'número de la Seguridad Social','NAF':'número de afiliación',
 'IMSERSO':'Imserso','ETT':'empresa de trabajo temporal','INGESA':'Ingesa','OIT':'o i te','UGT':'u ge te','CCOO':'Comisiones Obreras','CEOE':'ce o e',
 'CEPYME':'Cepyme','LISOS':'Lisos','IMV':'ingreso mínimo vital','ET':'Estatuto de los Trabajadores','DNI':'de ene i','IPA':'incapacidad permanente absoluta',
 'GI':'gran invalidez','EVI':'equipo de valoración de incapacidades','CAS':'ce a ese','ESO':'eso','TA':'te a','COE':'coeficientes reductores de edad','UE':'Unión Europea','PNC':'pensión no contributiva',
 'IRPF':'i erre pe efe','IVA':'iva','NIF':'nif','CIF':'cif','PYME':'pyme','PYMES':'pymes','MUTUAS':'mutuas','LGT':'ley general tributaria','LPAC':'ley del procedimiento administrativo común',
 'TJUE':'Tribunal de Justicia de la Unión Europea','CENDOJ':'Cendoj','LEC':'ley de enjuiciamiento civil','LECrim':'ley de enjuiciamiento criminal','LJCA':'ley de la jurisdicción contencioso administrativa',
 'LRJS':'ley reguladora de la jurisdicción social','LOFCS':'ley orgánica de fuerzas y cuerpos de seguridad','MF':'Ministerio Fiscal','EOMF':'estatuto orgánico del Ministerio Fiscal',
 'CTA':'cuenta ajena','CP':'contingencias profesionales','ISSM':'i ese ese eme','ONU':'onu','OTAN':'otan','PP':'pe pe','PSOE':'pesoe','UCD':'u ce de',
}
FEM_EXC = {'día','días','mapa','mapas','problema','problemas','sistema','sistemas','programa','programas','tema','temas','clima','idioma','esquema','esquemas','dilema','poema','planeta','sofá','papá'}
FEM_EXTRA = {'vez','veces','sesión','sesiones','mujer','mujeres','reunión','reuniones','resolución','resoluciones','votación','votaciones','legislación','sección','secciones','acción','acciones',
             'fase','fases','clase','clases','parte','partes','base','bases','ley','leyes','fuente','fuentes','unidad','unidades','comunidad','comunidades','edad','mitad','autoridad','sociedad',
             'cuantía','cuantías','mensualidad','mensualidades','paga','pagas','plaza','plazas','modalidad','modalidades','situación','situaciones','prestación','prestaciones','comisión','comisiones',
             'disposición','disposiciones','especialidad','especialidades','jurisdicción','actividad','actividades','causa','causas','vocalía','vocalías','instancia','instancias'}

def is_fem(w):
    w = w.lower().strip('.,;:()')
    if not w or w in FEM_EXC: return False
    if w in FEM_EXTRA: return True
    if w in ('horas','hora','semanas','semana','personas','persona','jornadas','jornada','cuotas','cuota','pagas','categorías','categoría','plazas'): return True
    return bool(re.search(r'(a|as)$', w)) and w not in ('cada','más','para','hasta','sobra','contra','fecha') and len(w) > 2 and not re.search(r'(ista|istas)$', w)

def num_words(m_int, nextword):
    s = card(m_int)
    if nextword and re.match(r'[a-záéíóúñ]', nextword, re.I) and nextword.lower().strip('.,;:') not in ('de','del','y','o','u','e','a','al','por','que','en','es','son','más','menos','entre','con','sin','punto','coma','igual','hasta','desde','como','se','no','ni','x'):
        if is_fem(nextword): return fem(s)
        return apoc(s)
    return s

def dec_words(intpart, frac):
    f = frac
    lead = ''
    while len(f) > 1 and f[0] == '0': lead += 'cero '; f = f[1:]
    return card(intpart) + ' coma ' + lead + card(int(f))

def norm(t):
    t = ' ' + t + ' '
    t = t.replace('ASOCIACIÓNLO', 'asociación, ley orgánica')
    t = re.sub(r'\bvs\.?(?=\s)', 'frente a', t); t = re.sub(r'\betc\.?', 'etcétera', t); t = re.sub(r'\bPte\.', 'presidente', t)
    t = re.sub(r'\bmáx\.', 'máximo', t); t = re.sub(r'\bmín\.', 'mínimo', t); t = re.sub(r'\bart…', 'artículo', t); t = t.replace('gestoraslas', 'gestoras: las')
    t = re.sub(r'\bCap\.\s*', 'Capítulo ', t); t = re.sub(r'\bs\.\s*(?=[XVI]+\b)', 'siglo ', t)
    t = re.sub(r'\bn[º°]\s*', 'número ', t)
    t = t.replace('…', '.').replace('⏹', '').replace('⏸', '').replace('↩', '').replace('—', 'nada').replace('≈', 'unos ').replace('÷', ' entre ').replace('×', ' por ')
    t = re.sub(r'−\s*(\d)', r'menos \1', t).replace('−', ' menos ')
    t = re.sub(r'<\s*', ' menos de ', t); t = re.sub(r'>\s*', ' más de ', t)
    # fechas
    t = re.sub(r'\b(\d{1,2})-(\d{1,2})-(\d{4})\b', lambda m: f"{m.group(1)} de {MESN[int(m.group(2))]} de {m.group(3)}" if 1 <= int(m.group(2)) <= 12 else m.group(0), t)
    t = re.sub(r'\b(\d{1,2})-(ene|feb|mar|abr|may|jun|jul|ago|sep|oct|nov|dic)\b', lambda m: f"{m.group(1)} de {MES[m.group(2)]}", t)
    # «por unidad»
    t = re.sub(r'\s*/\s*(año|mes|día|semana|hora)\b', r' al \1', t).replace(' al semana', ' a la semana').replace(' al hora', ' a la hora')
    t = re.sub(r'(\d)\s*/\s*M\b', r'\1 por cada millón de habitantes', t)
    # romanos
    def rom(m):
        pre, r = m.group(1) or '', m.group(2); n = ROM.get(r)
        if not n: return m.group(0)
        if pre and pre.lower().startswith('siglo'): return pre + card(n)
        return pre + (ORDM[n] if n <= 10 else card(n))
    t = re.sub(r'((?:Títulos?|Capítulos?|Libro|Sección|Felipe|Carlos|Alfonso|Juan Carlos|siglo|Isabel|y|a)\s+)?\b(I{1,3}|IV|VI{0,3}|IX|XI{0,3}|XIV|XV|XIX|XXI?)\b(?!\.\w)', lambda m: rom(m) if (m.group(1) or len(m.group(2)) > 1) else m.group(0), t)
    t = re.sub(r'(^|[\s(,:])I(?=\s*:)', r'\1primero', t)
    # siglas tipo TA.1
    t = re.sub(r'\bTA\.(\d+)', lambda m: 'te a ' + card(m.group(1)), t)
    t = re.sub(r'([A-Z])\s*/\s*(\d)', r'\1 \2', t)
    # ordinales que quedan
    t = re.sub(r'(\d+)\.?ª', lambda m: fem(card(m.group(1))), t); t = re.sub(r'(\d+)\.?º', r'\1', t)
    t = re.sub(r'\bArts\.', 'Artículos', t); t = re.sub(r'\bArt\.', 'Artículo', t)
    t = re.sub(r'(\d)\.([a-z])\b', r'\1, letra \2', t)
    t = re.sub(r'(\d)([a-záéíóúñA-ZÁÉÍÓÚÑ]{2,})', r'\1: \2', t)
    t = re.sub(r'([a-záéíóúñ])-([A-Za-záéíóúñÁÉÍÓÚÑ])', r'\1 \2', t)
    # artículos con puntos (122.2, 149.1.17) — no miles
    def dotted(m):
        s = m.group(0)
        if re.fullmatch(r'\d{1,3}(\.\d{3})+(,\d+)?', s): return s
        return ' punto '.join(card(int(p)) for p in s.split('.'))
    t = re.sub(r'\b\d+(?:\.\d+)+\b(?!,\d)', dotted, t)
    # porcentajes
    t = re.sub(r'(\d)\s*%', r'\1 por ciento', t).replace('%', ' por ciento')
    # importes con decimales en euros
    def eur(m):
        i = int(m.group(1).replace('.', '')); f = m.group(2)
        if f and int(f) > 0:
            f2 = f.ljust(2, '0')[:2]; return f"{apoc(card(i))} {'euro' if i == 1 else 'euros'} con {card(int(f2))} céntimos" if i else f"{card(int(f2))} céntimos"
        return 'un euro' if i == 1 else f"{apoc(card(i))} euros"
    t = re.sub(r'\b(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d+))?\s+euros\b', eur, t)
    t = re.sub(r'\b(millón|millones) euros', r'\1 de euros', t)
    # decimales
    t = re.sub(r'\b(\d{1,3}(?:\.\d{3})+|\d+),(\d+)\b', lambda m: dec_words(int(m.group(1).replace('.', '')), m.group(2)), t)
    # rangos
    t = re.sub(r'\b(\d+)\s*[-–]\s*(\d+)\b', r'\1 a \2', t)
    t = t.replace(' – ', ' a ').replace('–', ' a ')
    # enteros (con o sin separador de miles)
    def integ(m):
        n = int(m.group(1).replace('.', '')); nxt = m.group(2) or ''
        return num_words(n, nxt.strip()) + nxt
    t = re.sub(r'\b(\d{1,3}(?:\.\d{3})+|\d+)\b(\s+[^\s\d]+)?', integ, t)
    t = re.sub(r'\bREMar\b', 'régimen especial del mar', t)
    t = re.sub(r'([A-ZÁÉÍÓÚÑ]{3,})([a-záéíóúñ])', r'\1: \2', t)
    # siglas
    def acr(m):
        w = m.group(0)
        if w in ACR: return ACR[w]
        return w.lower() if len(w) > 1 else w
    t = re.sub(r'\b[A-ZÁÉÍÓÚÑ][A-ZÁÉÍÓÚÑ]+\b|\bLECrim\b', acr, t)
    t = re.sub(r'\s*/\s*', ' o ', t)
    t = re.sub(r'\(\s*', ', ', t); t = re.sub(r'\s*\)', ',', t)
    t = re.sub(r'\s*;\s*', '; ', t)
    t = re.sub(r'\s+([.,:;])', r'\1', t); t = re.sub(r'([,:;])\s*([.,:;])', r'\2', t); t = re.sub(r',\s*,', ',', t)
    t = re.sub(r':\s*([.,])', r'\1', t); t = re.sub(r'([?!])\s*[,.]', r'\1', t)
    t = re.sub(r'\s+', ' ', t).strip()
    t = re.sub(r'^[,.:;]\s*', '', t)
    return t

if __name__ == '__main__':
    import sys, json
    for s in sys.argv[1:]: print(norm(s))
