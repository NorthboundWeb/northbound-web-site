import math
W=5.2;P=math.radians(11);ZLO,ZHI=-2.15,8.95;hv=(ZHI-ZLO)*math.cos(P);mid=(ZHI+ZLO)/2
def pt(x,y,z): return round(x/W*100,2), round((.5-((z-mid)*math.cos(P)+y*math.sin(P))/hv)*100,2)
print('tile',720,round(720*hv/W),'ratio',W/hv)
for n,a in dict(win_tl=(.32,.03,2.77),win_br=(3.92,.03,.62),fascia_tl=(.25,-.16,3.60),fascia_br=(4.95,-.16,3.02),pave=(0,0,0),kerb=(0,-2.5,-.14),front_tl=(0,-.3,3.74),front_br=(5.2,-.05,.0),door_tl=(4.16,.12,2.35),door_br=(5.0,.12,.1),over_tl=(4.16,.13,2.97),eaves=(0,0,6.35)).items(): print(n,pt(*a))
