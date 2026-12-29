from pathlib import Path
import json
from sonoris_genre_compiler import compile_composition_request
root=Path(__file__).parent
form=[('Fuse',4,'staggered fuzz riff'),('Back alley',8,'choked guitar and exposed bass'),('Rent due',8,'open chord explosion'),('Break',4,'half time toms and bent lead'),('Last call',8,'hook returns with octave answer')]
profile=dict(id='polly.grunge.1',label='Rat Hole Grunge',family='rock',preferred_bpm=96,tempo_bpm=[76,88,108,124],meters=['4/4'],default_meter='4/4',
 form=[dict(section=n,bars=b,gesture=g) for n,b,g in form],gestures={g:n for n,b,g in form},
 roles={'pulse':['kit','pick bass'],'hook':['fuzz guitar','octave lead']},structural_laws={'quiet_loud_contrast':True,'hook_return':True},
 harmony=dict(center='D minor',behaviors=['drop D pedal','flat second scrape','open fifths']),
 performance={'bass':'lock to kick and answer in gaps','drums':'heavy backbeat, live flams'},production={'guitars':'wide fuzz','kit':'dry snare and room tails'})
path=root/'polly-grammar.json'
path.write_text(json.dumps(dict(schema='dio.sonoris.genre_grammar_catalog.v1',compiler_version='polly-r2',blend_policy={'secondary_weight_max':0.25},profiles={'grunge':profile}),indent=2))
plan=compile_composition_request(dict(genre='grunge',title="Rent’s Due at the Rat Hole",mood='defiant and filthy',purpose='Rat Hole rehearsal'),catalog_path=path)
(root/'rent-plan.json').write_text(json.dumps(plan,indent=2))
print(plan['musical_frame'],plan['sections'])
