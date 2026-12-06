# synthetic historian export for the demo (NOT real plant data)
import csv, random, math
random.seed(201)
with open('p201a.csv','w',newline='') as f:
    w=csv.writer(f); w.writerow(['time','tag','flow_m3h','vib_mm_s'])
    for t in range(121):
        hh=4+t//60; mm=t%60
        flow = 180 if t<40 else (210 if t<90 else 190)
        flow += random.gauss(0,1.5)
        vib = 1.20 + 0.012*flow + random.gauss(0,0.05)
        if t>=70: vib += 0.0035*(t-70)**1.35
        w.writerow([f'{hh:02d}:{mm:02d}','P-201A',round(flow,1),round(vib,3)])
