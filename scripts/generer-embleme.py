"""Génère l'emblème de Laurier : couronne de laurier symétrique (SVG)."""
import math, sys

def branche(cx, cy, r, a0, a1, n, cote):
    """Feuilles le long d'un arc de cercle ; cote = -1 (gauche) ou 1 (droite)."""
    out = []
    # tige
    pts = []
    for i in range(41):
        a = math.radians(a0 + (a1 - a0) * i / 40)
        pts.append((cx + cote * r * math.sin(a), cy + r * math.cos(a)))
    d = 'M' + ' L'.join(f'{x:.2f},{y:.2f}' for x, y in pts)
    out.append(('tige', d))
    for i in range(n):
        t = (i + 0.5) / n
        a = math.radians(a0 + (a1 - a0) * t)
        x = cx + cote * r * math.sin(a)
        y = cy + r * math.cos(a)
        # tangente de l'arc
        tang = math.degrees(math.atan2(-r * math.sin(a), cote * r * math.cos(a)))
        taille = 1 - 0.4 * t
        for s in (-1, 1):  # feuille extérieure / intérieure
            rot = tang + s * 38 * cote
            dx = s * cote * 0  # placement sur la tige
            out.append(('feuille', (x + dx, y, 6.6 * taille, 2.5 * taille, rot)))
    return out

def svg(fond=True, couleur='#f6f1e6', taille=64):
    els = []
    cx, cy, r = 32, 30, 19
    for cote in (-1, 1):
        for kind, v in branche(cx, cy, r, -14, 140, 7, cote):
            if kind == 'tige':
                els.append(f'<path d="{v}" fill="none" stroke="{couleur}" stroke-width="1.6" stroke-linecap="round"/>')
            else:
                x, y, rx, ry, rot = v
                # décaler la feuille le long de son axe pour qu'elle parte de la tige
                ox = x + math.cos(math.radians(rot)) * rx * 0.85
                oy = y + math.sin(math.radians(rot)) * rx * 0.85
                els.append(f'<ellipse cx="{ox:.2f}" cy="{oy:.2f}" rx="{rx:.2f}" ry="{ry:.2f}" transform="rotate({rot:.1f} {ox:.2f} {oy:.2f})" fill="{couleur}"/>')
    ruban = f'<path d="M27.5 52 L32 48.6 L36.5 52" fill="none" stroke="#d6a948" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>'
    etoile = '<circle cx="32" cy="22.5" r="3.4" fill="#d6a948"/>'
    bg = '<rect width="64" height="64" rx="15" fill="#2c6a4c"/>' if fond else ''
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">{bg}{"".join(els)}{ruban if fond else ""}{etoile if fond else ""}</svg>'

if __name__ == '__main__':
    open('public/icone.svg', 'w').write(svg(True))
    open('src/assets/embleme.svg', 'w').write(svg(True))
    open('src/assets/laurier-filigrane.svg', 'w').write(svg(False, '#f6f1e6'))
    # Version maskable : marge de sécurité de 10 %
    s = svg(True).replace('viewBox="0 0 64 64"', 'viewBox="-6 -6 76 76"').replace('<rect width="64" height="64" rx="15"', '<rect x="-6" y="-6" width="76" height="76"')
    open('public/icone-maskable.svg', 'w').write(s)
    print(svg(True))
