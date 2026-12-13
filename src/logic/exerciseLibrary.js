import { EXERCISE_DB, EQUIPMENT_TYPES } from './database';
import { formatExerciseName, formatGermanText } from './displayLabels';
import { SUBMUSCLE_ID_TO_LABEL } from './muscleMap';
import mediaQueries from './exerciseMediaQueries.json';

export const EXERCISE_TYPE_OPTIONS = [
  { id: 'all', label: 'Alle' },
  { id: 'compound', label: 'Verbund' },
  { id: 'isolation', label: 'Isolation' },
];

const ENGLISH_NAME_HINT = /\b(press|curl|raise|fly|row|pull|push|extension|bench|cable|machine|bodyweight|squat|bridge|carry|plank|crunch|shrug|dip|deck|lateral|reverse|front|rear|supported|overhead|single-arm|standing|seated|walk|kickback|pallof|wheel|rollout|t-?bar|rack)\b/i;
const GERMAN_NAME_HINT = /\b(bank|druecken|rudern|heben|zug|kniebeuge|waden|nacken|unterarm|koerpergewicht|ausfallschritte|ruecken|bauch|seitlich|sitzend|stehend|liegestuetz|klimmzug|beuger|adduktor|beinpresse|schraegbank)\b/i;

const EQUIPMENT_LABELS = EQUIPMENT_TYPES.reduce((acc, item) => {
  acc[item.id] = item.label;
  return acc;
}, {});

const SEARCH_ALIAS_MAP = {
  'chest-incline-press': ['schraegbank', 'schraegbankdruecken', 'obere brust presse'],
  'chest-decline-press': ['negativbank', 'decline bankdruecken', 'untere brust presse'],
  'chest-pec-deck': ['butterfly', 'brustmaschine'],
  'chest-low-cable-fly': ['kabel flys unten', 'unterer kabelzug fly'],
  'back-straight-arm': ['ueberzug kabel', 'lat iso kabel', 'gestreckter latzug'],
  'back-pullups': ['klimmzuege', 'klimmzug'],
  'back-chest-supported-row': ['rudern brustauflage', 'brustgestuetztes rudern'],
  'back-rack-pull': ['blockziehen', 'teilkreuzheben', 'rack deadlift', 'kreuzheben aus dem rack'],
  'shoulder-military-press': ['schulterdruecken', 'overhead press'],
  'shoulder-lateral-raise': ['seitheben'],
  'shoulder-face-pull': ['face pull', 'hintere schulter kabel'],
  'shoulder-arnold-press': ['arnold druecken', 'arnold schulterpresse'],
  'shoulder-reverse-fly': ['reverse fly', 'hintere schulter fly'],
  'shoulder-upright-row': ['aufrechtes rudern'],
  'shoulder-front-raise': ['frontheben'],
  'shoulder-handstand-pushup': ['handstand liegestuetz', 'handstand pushup'],
  'arms-pushdown': ['trizeps pushdown', 'trizepsdruecken kabel'],
  'arms-hammer-curl': ['hammercurl', 'hammer curl'],
  'arms-barbell-curl': ['langhantelcurl', 'bizeps langhantel'],
  'arms-skull-crusher': ['trizeps extension liegend', 'franzoesisches druecken'],
  'arms-wrist-curl': ['unterarmcurl', 'handgelenk curl'],
  'arms-preacher-curl': ['scottcurl', 'bizepsmaschine polster'],
  'arms-overhead-triceps': ['trizeps ueberkopf', 'ueberkopf extension'],
  'arms-reverse-curl': ['reverse curl', 'obergriff curl'],
  'arms-incline-curl': ['schraegbank curl', 'bizeps schraegbank'],
  'arms-reverse-grip-pushdown': ['untergriff pushdown', 'trizeps untergriff'],
  'arms-diamond-pushup': ['diamant liegestuetz', 'enger liegestuetz'],
  'arms-chin-up': ['chin up', 'untergriff klimmzug'],
  'legs-press': ['beinpresse'],
  'legs-lunge': ['ausfallschritte', 'lunge'],
  'legs-curl': ['beinbeuger'],
  'legs-calf-raise': ['wadenheben'],
  'legs-hip-thrust': ['hueftstoss', 'glute bridge langhantel'],
  'legs-adductor-machine': ['adduktoren', 'innenseite oberschenkel'],
  'legs-bulgarian-split-squat': ['bulgarian split squat', 'bulgarische kniebeuge'],
  'legs-rdl': ['rumaenisches kreuzheben', 'romanian deadlift'],
  'legs-tibialis-raise': ['schienbeinheben', 'tibialis'],
  'legs-glute-bridge': ['glute bridge', 'bridges'],
  'legs-pistol-squat': ['einbeinige kniebeuge'],
  'legs-bodyweight-squat': ['koerpergewicht kniebeuge', 'air squat'],
  'core-cable-crunch': ['kabel crunch', 'bauch kabel'],
  'core-leg-raise': ['beinheben', 'haengendes beinheben'],
  'core-machine-crunch': ['crunch maschine', 'bauchmaschine'],
  'core-russian-twist': ['russian twist', 'rotation bauch'],
  'core-side-plank': ['seitlicher plank', 'seitenplanke'],
  'core-wood-chop': ['wood chop', 'holzfaeller kabel'],
  'core-plank': ['unterarmstuetz', 'unterarm plank', 'planke'],
  'core-mountain-climbers': ['mountain climber', 'bergsteiger'],
  'core-bicycle-crunch': ['fahrrad crunch', 'bicycle crunch'],
  'neck-flexion': ['nacken beugen', 'nacken flexion'],
  'neck-extension': ['nacken strecken', 'nacken extension'],
  'chest-incline-barbell': ['schraegbank langhantel', 'schraegbankdruecken langhantel'],
  'chest-decline-pushup': ['decline liegestuetz', 'liegestuetz mit erhoehten fuessen'],
  'back-single-arm-lat-pulldown': ['einarmiger latzug'],
  'back-back-extension': ['hyperextension', 'rueckenstrecker'],
  'back-barbell-shrug': ['langhantel shrug'],
  'back-tbar-row': ['t-bar rudern', 't bar row'],
  'shoulder-cable-lateral-raise': ['kabel seitheben'],
  'shoulder-machine-rear-delt': ['rear delt machine', 'hintere schulter maschine'],
  'shoulder-machine-lateral-raise': ['seitheben maschine'],
  'arms-bayesian-curl': ['bayesian curl', 'kabel curl gedehnt'],
  'arms-concentration-curl': ['konzentrationscurl'],
  'arms-cross-body-hammer': ['cross body hammer curl'],
  'arms-rope-hammer-curl': ['seil hammer curl'],
  'arms-cable-overhead-triceps': ['kabel ueberkopf trizeps', 'trizeps extension kabel'],
  'arms-single-arm-reverse-pushdown': ['einarmiger untergriff pushdown'],
  'legs-seated-calf-raise': ['sitzendes wadenheben'],
  'legs-standing-calf-raise': ['stehendes wadenheben'],
  'legs-nordic-curl': ['nordic hamstring curl'],
  'legs-cable-kickback': ['glute kickback kabel'],
  'legs-cossack-squat': ['cossack squat', 'seitliche kniebeuge'],
  'legs-cable-adduction': ['adduktion kabel'],
  'legs-banded-tibialis-raise': ['tibialis band'],
  'core-ab-wheel': ['ab wheel', 'rollout'],
  'core-pallof-press': ['pallof press', 'antirotation'],
  'neck-lateral-flexion': ['seitlicher nacken', 'nacken seitbeuge'],
  'arms-farmers-carry': ['farmer carry', 'farmers walk', 'griffkraft tragen'],
  'arms-bench-dips': ['bench dips', 'bank dips'],
  'back-cable-shrug': ['kabel shrug'],
  'legs-toe-raise-walk': ['heel walk', 'fersengang'],
  'chest-dumbbell-floor-press': ['dumbbell floor press', 'floor press kh', 'kurzhantel floor press', 'kurzhantel druecken boden', 'boden druecken'],
  'chest-dumbbell-bench-press': ['dumbbell bench press', 'kurzhantel bankdruecken', 'kurzhantel brustdruecken', 'flachbank kh', 'kh bankdruecken'],
  'chest-dumbbell-fly': ['dumbbell fly', 'dumbbell flys', 'kurzhantel flys', 'brust flys kurzhantel', 'flachbank flys'],
  'chest-band-press': ['band brustpresse', 'brustpresse band', 'widerstandsband brustpresse', 'band chest press', 'resistance band chest press', 'stehendes banddruecken', 'brust druecken band'],
  'chest-band-fly': ['band flys', 'brust flys mit band', 'band chest fly', 'resistance band chest fly', 'standing band fly', 'door anchor chest fly', 'banded chest fly'],
  'back-one-arm-dumbbell-row': ['one arm dumbbell row', 'single arm dumbbell row', 'einarmiges rudern', 'einarmiges kurzhantel rudern', 'kh rudern einarmig'],
  'back-band-row': ['band row', 'bandrudern', 'rudern band', 'widerstandsband rudern'],
  'back-inverted-row': ['inverted row', 'bodyweight row', 'australian pull up', 'australian pullup', 'umgekehrtes rudern', 'koerpergewicht rudern'],
  'back-band-lat-pulldown': ['band latzug', 'latzug band', 'widerstandsband latzug', 'knieender band latzug', 'tueranker latzug', 'band pulldown', 'resistance band lat pulldown'],
  'back-band-straight-arm-pulldown': ['band straight arm pulldown', 'straight arm pulldown band', 'gestreckter latzug band', 'lat iso band', 'band lat isolation'],
  'shoulder-dumbbell-press': ['dumbbell shoulder press', 'kurzhantel schulterdruecken', 'kh schulterdruecken', 'seated dumbbell press'],
  'shoulder-band-pull-apart': ['band pull apart', 'pull apart band', 'band auseinanderziehen', 'hintere schulter band'],
  'shoulder-band-lateral-raise': ['band lateral raise', 'band seitheben', 'seitheben band', 'widerstandsband seitheben'],
  'shoulder-band-face-pull': ['band face pull', 'face pull band', 'face pulls widerstandsband', 'widerstandsband face pull', 'band zum gesicht ziehen', 'hintere schulter band face pull', 'oberer ruecken band face pull'],
  'shoulder-band-external-rotation': ['band aussenrotation', 'aussenrotation band', 'rotatorenmanschette band', 'external rotation band', 'band external rotation', 'schulter aussenrotation'],
  'arms-cable-curl': ['cable curl', 'kabel curl', 'bizeps kabel', 'kabelzug curl', 'bizeps curl kabel'],
  'arms-band-curl': ['band curl', 'band curls', 'bizeps band', 'bizeps curl band', 'widerstandsband curl'],
  'arms-band-pushdown': ['band pushdown', 'trizeps band', 'trizepsdruecken band', 'band trizeps pushdown'],
  'arms-band-overhead-triceps-extension': ['band overhead triceps extension', 'trizeps ueberkopf band', 'widerstandsband trizeps ueberkopf', 'band french press', 'overhead extension band'],
  'arms-band-triceps-kickback': ['band triceps kickback', 'trizeps kickback band', 'band kickback', 'widerstandsband kickback', 'trizeps strecken band'],
  'legs-leg-extension': ['leg extension', 'beinstrecken', 'beinstrecker maschine', 'quadrizeps maschine'],
  'legs-hack-squat': ['hack squat', 'hackenschmidt', 'hack squat maschine', 'maschine kniebeuge'],
  'legs-goblet-squat': ['goblet squat', 'goblet kniebeuge', 'kurzhantel kniebeuge', 'kelchkniebeuge'],
  'legs-step-up': ['step up', 'step ups', 'box step up', 'aufsteiger', 'bank aufsteiger'],
  'legs-band-walk': ['band walk', 'lateral band walk', 'seitlicher band walk', 'miniband walk', 'glute band walk'],
  'legs-band-good-morning': ['band good morning', 'good morning band', 'widerstandsband good morning', 'hueftbeuge band'],
  'legs-band-glute-kickback': ['band glute kickback', 'glute kickback band', 'po kickback band', 'widerstandsband kickback beine', 'band hueftstreckung'],
  'legs-band-hamstring-curl': ['band hamstring curl', 'beinbeuger band', 'leg curl band', 'widerstandsband beinbeuger', 'hamstring curl zuhause'],
  'legs-band-leg-extension': ['band leg extension', 'beinstrecken band', 'quadrizeps band', 'widerstandsband beinstrecken', 'leg extension zuhause'],
  'legs-band-glute-bridge': ['band glute bridge', 'glute bridge band', 'miniband bridge', 'po bruecke band', 'hueftheben band'],
  'core-band-pallof-press': ['pallof press band', 'band pallof press', 'anti rotation band', 'antirotation band', 'rumpf band presse'],
  'core-band-wood-chop': ['band wood chop', 'wood chop band', 'holzfaeller band', 'rotation band core', 'widerstandsband wood chop'],
  'core-dead-bug': ['dead bug', 'deadbug', 'kaefer', 'toter kaefer', 'anti extension'],
  'core-reverse-crunch': ['reverse crunch', 'reverse crunches', 'umgekehrter crunch', 'beckenheben crunch', 'unterbauch crunch'],
  'legs-abductor-machine': ['abduktoren maschine', 'abductor machine', 'hip abduction', 'hueftabduktion', 'seitlicher gluteus'],
  'shoulder-machine-press': ['machine shoulder press', 'schulterpresse maschine', 'maschinen schulterdruecken', 'shoulder press machine'],
  'back-machine-row': ['machine row', 'maschinenrudern', 'rudermaschine', 'seated machine row', 'ruecken maschine rudern'],
  'legs-front-squat': ['front squat', 'frontkniebeuge', 'front kniebeuge', 'langhantel front squat'],
  'legs-sumo-deadlift': ['sumo deadlift', 'sumo kreuzheben', 'breites kreuzheben', 'sumo heben'],
  'back-dumbbell-pullover': ['dumbbell pullover', 'kurzhantel pullover', 'ueberzug kurzhantel', 'lat pullover'],
  'arms-dumbbell-triceps-kickback': ['dumbbell triceps kickback', 'trizeps kickback kurzhantel', 'kickback kh', 'kurzhantel kickback'],
  'core-v-up': ['v up', 'v-up', 'klappmesser', 'jackknife sit up', 'bauch klappmesser'],
  'core-bird-dog': ['bird dog', 'vierfuessler diagonal', 'diagonalstrecken', 'rueckenwaage vierfuessler'],
  'chest-dumbbell-squeeze-press': ['dumbbell squeeze press', 'squeeze press', 'kurzhantel squeeze press', 'hex press', 'hanteln zusammendruecken'],
  'back-renegade-row': ['renegade row', 'plank row', 'rudern in plank', 'kurzhantel plank rudern', 'anti rotation rudern'],
  'shoulder-landmine-press': ['landmine press', 'half kneeling landmine press', 'hal kniend landmine press', 'landmine schulterdruecken'],
  'arms-ez-bar-curl': ['ez bar curl', 'sz curl', 'sz stange curl', 'bizeps sz stange', 'ez curl'],
  'legs-smith-machine-squat': ['smith machine squat', 'smith squat', 'smith maschine kniebeuge', 'multipresse kniebeuge'],
  'legs-lying-leg-curl': ['lying leg curl', 'liegender leg curl', 'liegender beinbeuger', 'hamstring curl maschine'],
  'legs-walking-lunge': ['walking lunge', 'gehende ausfallschritte', 'ausfallschritte vorwaerts', 'bodyweight walking lunge'],
  'core-hollow-hold': ['hollow hold', 'hollow body hold', 'hollow body', 'anti extension hold', 'bauch hollow'],
  'core-plank-shoulder-tap': ['plank shoulder tap', 'shoulder taps', 'plank schulter taps', 'schulter antippen plank'],
  'legs-single-leg-glute-bridge': ['single leg glute bridge', 'einbeinige glute bridge', 'einbeinige bruecke', 'single leg bridge'],
  'legs-single-leg-rdl': ['single leg rdl', 'single leg romanian deadlift', 'einbeiniger rdl', 'einbeiniges rumaenisches kreuzheben', 'einbeiniger deadlift'],
  'legs-cable-abduction': ['cable abduction', 'hip abduction cable', 'abduktion kabelzug', 'kabel abduktion', 'seitlicher gluteus kabel'],
  'legs-single-leg-calf-raise': ['single leg calf raise', 'einbeiniges wadenheben', 'einbeinige wade', 'wadenheben einbeinig'],
  'back-superman': ['superman', 'superman hold', 'rueckenstrecker boden', 'bauchlage rueckenheben'],
  'back-good-morning': ['good morning', 'barbell good morning', 'langhantel good morning', 'hueftbeuge langhantel'],
  'shoulder-pike-pushup': ['pike push up', 'pike pushup', 'pike liegestuetz', 'schulter liegestuetz', 'schulter pike'],
  'chest-knee-pushup': ['knee push up', 'knee pushup', 'knie liegestuetz', 'liegestuetz auf knien', 'pushup regression'],
  'chest-smith-machine-bench-press': ['smith machine bench press', 'smith bankdruecken', 'multipresse bankdruecken', 'smith chest press'],
  'chest-incline-dumbbell-fly': ['incline dumbbell fly', 'schraegbank fly', 'schraegbank kurzhantel fly', 'upper chest fly'],
  'chest-cable-press': ['cable chest press', 'stehende kabel brustpresse', 'kabel brustdruecken', 'cable press chest'],
  'chest-wide-pushup': ['wide push up', 'wide pushup', 'breite liegestuetze', 'wide grip push up'],
  'chest-deficit-pushup': ['deficit push up', 'deficit pushup', 'liegestuetz mit defizit', 'push up handles'],
  'chest-single-arm-cable-press': ['single arm cable press', 'einarmige kabel brustpresse', 'einarmiges kabel druecken', 'anti rotation cable press'],
  'chest-archer-pushup': ['archer push up', 'archer pushup', 'bogenschuetzen liegestuetz', 'einarmige liegestuetz vorstufe', 'seitliche liegestuetz'],
  'chest-high-to-low-cable-fly': ['high to low cable fly', 'high cable fly', 'cable crossover high to low', 'kabel fly von oben', 'high to low crossover'],
  'chest-close-grip-pushup': ['close grip push up', 'close grip pushup', 'enge liegestuetz', 'trizeps liegestuetz eng', 'narrow push up'],
  'chest-single-arm-dumbbell-bench-press': ['single arm dumbbell bench press', 'one arm dumbbell bench press', 'einarmiges kurzhantel bankdruecken', 'unilateral dumbbell press', 'anti rotation bench press'],
  'chest-staggered-pushup': ['staggered push up', 'staggered pushup', 'versetzte liegestuetz', 'offset push up', 'asymmetrische liegestuetz'],
  'chest-typewriter-pushup': ['typewriter push up', 'typewriter pushup', 'typewriter liegestuetz', 'seitlich tiefe liegestuetz', 'wide push up shift'],
  'back-neutral-grip-pulldown': ['neutral grip lat pulldown', 'parallelgriff latzug', 'neutraler latzug', 'v grip pulldown'],
  'back-meadows-row': ['meadows row', 'landmine row einarmig', 'einarmiges landmine rudern', 'barbell sleeve row'],
  'back-barbell-seal-row': ['barbell seal row', 'seal row', 'langhantel seal row', 'seal rudern'],
  'back-underhand-barbell-row': ['underhand barbell row', 'reverse grip barbell row', 'untergriff rudern', 'langhantel rudern untergriff'],
  'back-assisted-pullup': ['assisted pull up', 'assisted pullup', 'klimmzug maschine', 'assisted pull-up machine'],
  'back-kneeling-single-arm-pulldown': ['kneeling single arm pulldown', 'einarmiger kniender latzug', 'single arm cable pulldown', 'latzug einarmig kniend'],
  'back-scapular-pullup': ['scapular pull up', 'scapular pullup', 'schulterblatt klimzug', 'scap pull up', 'straight arm hang shrug'],
  'back-dead-hang': ['dead hang', 'passiver hang', 'haengen stange', 'griffkraft hang', 'klimmzugstange haengen'],
  'back-prone-swimmer': ['prone swimmer', 'swimmer exercise', 'bauchlage swimmer', 'prone shoulder swimmer', 'ruecken swimmer'],
  'back-bird-dog-row': ['bird dog row', 'bird dog dumbbell row', 'bird dog rudern', 'einarmiges bird dog rudern', 'anti rotation row'],
  'back-half-kneeling-single-arm-cable-row': ['half kneeling single arm cable row', 'half kneeling cable row', 'einarmiges kabelrudern halbkniend', 'anti rotation cable row', 'single arm kneeling row'],
  'back-wide-grip-lat-pulldown': ['wide grip lat pulldown', 'wide pulldown', 'breiter latzug', 'latzug breitgriff', 'wide grip pulldown'],
  'back-standing-single-arm-cable-row': ['standing single arm cable row', 'standing cable row one arm', 'einarmiges kabelrudern stehend', 'standing cable row anti rotation', 'single arm standing row'],
  'shoulder-cuban-rotation': ['cuban rotation', 'cuban press rotation', 'dumbbell cuban rotation', 'rotatoren cuban'],
  'shoulder-incline-dumbbell-y-raise': ['incline dumbbell y raise', 'y raise schraegbank', 'prone y raise', 'dumbbell y raise'],
  'shoulder-push-press': ['push press', 'barbell push press', 'langhantel push press', 'schulter push press'],
  'shoulder-cable-front-raise': ['cable front raise', 'kabel frontheben', 'front raise cable', 'vordere schulter kabel'],
  'shoulder-prone-t-raise': ['prone t raise', 'dumbbell t raise', 't raise schraegbank', 'hintere schulter t raise'],
  'shoulder-cable-external-rotation': ['cable external rotation', 'aussenrotation kabel', 'rotatorenmanschette kabel', 'schulter aussenrotation kabel'],
  'shoulder-cable-internal-rotation': ['cable internal rotation', 'innenrotation kabel', 'rotatorenmanschette innenrotation', 'schulter innenrotation kabel'],
  'shoulder-band-internal-rotation': ['band internal rotation', 'innenrotation band', 'rotatorenmanschette band innen', 'schulter innenrotation band'],
  'shoulder-side-lying-external-rotation': ['side lying external rotation', 'seitlage aussenrotation', 'rotatorenmanschette seitlage', 'dumbbell external rotation'],
  'shoulder-scapular-wall-slide': ['scapular wall slide', 'wall slide', 'schulter wall slide', 'wand gleiten schulter'],
  'shoulder-dumbbell-scaption': ['dumbbell scaption', 'scaption raise', 'scaption kurzhantel', 'schulterblattebene heben', 'thumbs up raise'],
  'shoulder-scapular-pushup': ['scapular push up', 'push up plus', 'scapula liegestuetz', 'serratus push up', 'schulterblatt liegestuetz'],
  'shoulder-leaning-cable-lateral-raise': ['leaning cable lateral raise', 'lean away cable lateral raise', 'leaning cable side raise', 'kabel seithen leaning', 'lean away seithen'],
  'shoulder-dumbbell-z-press': ['dumbbell z press', 'z press dumbbell', 'kurzhantel z press', 'sitzendes boden schulterdruecken', 'long sit overhead press'],
  'shoulder-band-pass-through': ['band pass through', 'shoulder pass through', 'band passthrough', 'schulter pass through band', 'band mobility overhead'],
  'shoulder-cable-y-raise': ['cable y raise', 'cable y-raise', 'kabel y raise', 'lower trap cable raise', 'diagonal cable raise'],
  'shoulder-wall-walk': ['wall walk', 'wall walks', 'handstand wall walk', 'wand hochlaufen', 'wall climb shoulder'],
  'arms-spider-curl': ['spider curl', 'dumbbell spider curl', 'spider curls', 'bizeps spider curl'],
  'arms-zottman-curl': ['zottman curl', 'zottman curls', 'zottman kurzhantel curl', 'curl mit proniertem ablassen'],
  'arms-drag-curl': ['drag curl', 'barbell drag curl', 'langhantel drag curl', 'bizeps drag curl'],
  'arms-cable-triceps-kickback': ['cable triceps kickback', 'kabel trizeps kickback', 'triceps kickback cable', 'einarmiger kabel kickback'],
  'arms-lying-dumbbell-triceps-extension': ['lying dumbbell triceps extension', 'dumbbell skull crusher', 'kurzhantel trizepsstreckung liegend', 'lying db triceps extension'],
  'arms-tate-press': ['tate press', 'dumbbell tate press', 'trizeps tate press', 'elbows out triceps press'],
  'arms-overhead-cable-curl': ['overhead cable curl', 'high cable curl', 'cable biceps curl overhead', 'bizeps kabelzug oben', 'doppel kabel curl'],
  'arms-cross-body-cable-triceps-extension': ['cross body cable triceps extension', 'cross body triceps extension', 'diagonal cable triceps extension', 'trizeps kabel quer', 'einarmige kabel trizepsstreckung'],
  'arms-reverse-dumbbell-wrist-curl': ['reverse dumbbell wrist curl', 'reverse wrist curl dumbbell', 'handgelenkstrecken kurzhantel', 'unterarmstrecker kurzhantel', 'palms down wrist curl'],
  'arms-sphinx-pushup': ['sphinx push up', 'sphinx pushup', 'triceps bodyweight extension', 'unterarm zu hand plank', 'trizeps liegestuetz sphinx'],
  'arms-dumbbell-pronation-supination': ['dumbbell pronation supination', 'forearm pronation supination', 'unterarm rotation kurzhantel', 'pronation supination dumbbell', 'forearm rotation'],
  'arms-single-arm-overhead-cable-triceps-extension': ['single arm overhead cable triceps extension', 'one arm overhead cable triceps extension', 'einarmige kabel trizepsstreckung ueberkopf', 'overhead cable triceps one arm', 'single arm cable overhead extension'],
  'legs-reverse-lunge': ['reverse lunge', 'rueckwaerts ausfallschritt', 'reverse lunges', 'backward lunge'],
  'legs-wall-sit': ['wall sit', 'wandsitz', 'wall squat hold', 'isometrische kniebeuge'],
  'legs-frog-pump': ['frog pump', 'frog pumps', 'frosch pump', 'frog glute bridge'],
  'legs-dumbbell-split-squat': ['dumbbell split squat', 'kurzhantel split squat', 'split squat dumbbells', 'stationaerer ausfallschritt'],
  'legs-seated-leg-curl': ['seated leg curl', 'sitzender beinbeuger', 'seated hamstring curl', 'beinbeuger sitzend'],
  'legs-lateral-lunge': ['lateral lunge', 'side lunge', 'seitlicher ausfallschritt', 'adduktoren lunge'],
  'legs-curtsy-lunge': ['curtsy lunge', 'curtsy ausfallschritt', 'diagonaler ausfallschritt', 'cross behind lunge'],
  'legs-clamshell': ['clamshell', 'clam shell', 'seitlage muschel', 'glute med clamshell', 'hueft aussenrotation seitlage'],
  'legs-side-lying-hip-abduction': ['side lying hip abduction', 'seitliches beinheben seitlage', 'side lying leg raise', 'glute med leg raise'],
  'legs-cable-pull-through': ['cable pull through', 'pull through kabel', 'seilzug pull through', 'kabel hueftstreckung', 'glute cable pull through'],
  'legs-lateral-step-down': ['lateral step down', 'side step down', 'seitlicher step down', 'box step down', 'kontroll step down'],
  'legs-reverse-nordic-curl': ['reverse nordic curl', 'reverse nordic', 'umgekehrter nordic curl', 'quad nordic', 'kneeling quad lean'],
  'legs-hip-airplane': ['hip airplane', 'hueft airplane', 'single leg hip airplane', 'hip rotation balance', 'glute med hip airplane'],
  'legs-copenhagen-plank': ['copenhagen plank', 'copenhagen side plank', 'adduktoren plank', 'kopenhagen plank', 'copenhagen adductor plank'],
  'legs-spanish-squat': ['spanish squat', 'band spanish squat', 'spanische kniebeuge', 'band kniebeuge hinter knien', 'quad band squat'],
  'legs-sissy-squat': ['sissy squat', 'bodyweight sissy squat', 'sissy kniebeuge', 'quad lean squat', 'sissy squat koerpergewicht'],
  'legs-standing-cable-hamstring-curl': ['standing cable hamstring curl', 'standing cable leg curl', 'cable hamstring curl', 'stehender kabel beinbeuger', 'fussmanschette hamstring curl'],
  'legs-front-foot-elevated-split-squat': ['front foot elevated split squat', 'ffess', 'front foot elevated lunge', 'split squat vorderer fuss erhoeht', 'quad split squat'],
  'legs-slider-hamstring-curl': ['slider hamstring curl', 'hamstring slider curl', 'towel hamstring curl', 'beinbeuger slider', 'hamstring curl boden'],
  'legs-single-leg-hip-thrust': ['single leg hip thrust', 'einbeiniger hip thrust', 'single leg glute thrust', 'hip thrust einbeinig', 'glute bridge bench single leg'],
  'legs-90-90-hip-switch': ['90 90 hip switch', '90/90 hip switch', 'hip switch', 'huefte 90 90 wechsel', 'hip internal external rotation'],
  'legs-skater-squat': ['skater squat', 'skater squats', 'einbeinige skater squat', 'single leg skater squat', 'rear foot hover squat'],
  'legs-hamstring-walkout': ['hamstring walkout', 'hamstring walk out', 'heel walkout bridge', 'beinbeuger walkout', 'glute bridge walkout'],
  'core-toe-touch-crunch': ['toe touch crunch', 'toe touches', 'zehen crunch', 'toe reach crunch'],
  'core-flutter-kicks': ['flutter kicks', 'flutter kick', 'flatter kicks', 'lower abs kicks'],
  'core-heel-taps': ['heel taps', 'heel touch', 'fersen taps', 'oblique heel taps'],
  'core-sit-up': ['sit up', 'sit-up', 'situps', 'klassischer sit up'],
  'core-standing-cable-rotation': ['standing cable rotation', 'cable torso rotation', 'kabel rotation stehend', 'horizontal cable rotation'],
  'core-half-kneeling-cable-lift': ['half kneeling cable lift', 'kabel lift halbkniend', 'low to high cable lift', 'diagonaler kabel lift'],
  'core-half-kneeling-cable-chop': ['half kneeling cable chop', 'kabel chop halbkniend', 'high to low cable chop', 'diagonaler kabel chop'],
  'core-half-kneeling-pallof-press': ['half kneeling pallof press', 'pallof press halbkniend', 'anti rotation cable press', 'antirotation kabel halbkniend'],
  'core-landmine-rotation': ['landmine rotation', 'landmine 180', 'langhantel rotation', 'landmine rumpfrotation'],
  'core-side-plank-rotation': ['side plank rotation', 'side plank thread the needle', 'seitstuetz rotation', 'thread the needle plank'],
  'core-plank-hip-dips': ['plank hip dips', 'forearm plank hip dips', 'plank hueft dips', 'unterarmstuetz hip dips'],
  'core-cable-anti-rotation-walkout': ['cable anti rotation walkout', 'pallof walkout', 'anti rotation walkout', 'kabel anti rotation walkout'],
  'core-quadruped-thoracic-rotation': ['quadruped thoracic rotation', 'vierfuessler rotation', 'thread the needle quadruped', 'brustwirbelsaeule rotation'],
  'core-bear-crawl': ['bear crawl', 'baerengang', 'bear walk', 'vierfuessler crawl', 'krabbeln core'],
  'core-suitcase-carry': ['suitcase carry', 'einseitiges tragen', 'koffer tragen', 'single arm carry', 'anti lateral flexion carry'],
  'core-dumbbell-windmill': ['dumbbell windmill', 'windmill kurzhantel', 'kurzhantel windmill', 'core windmill', 'rotation seitneigung'],
  'core-hanging-knee-raise': ['hanging knee raise', 'haengendes knieheben', 'knee raise hang', 'klimmzugstange knieheben', 'unterbauch hang'],
  'core-dumbbell-turkish-get-up': ['turkish get up', 'dumbbell turkish get up', 'tuerkisches aufstehen', 'get up kurzhantel'],
  'core-side-plank-hip-abduction': ['side plank hip abduction', 'side plank leg raise', 'seitstuetz beinheben', 'side plank abduction', 'seitlicher plank abduktion'],
  'core-dead-bug-pullover': ['dead bug pullover', 'dead bug dumbbell pullover', 'kurzhantel dead bug pullover', 'anti extension pullover', 'dead bug mit hantel'],
  'core-plank-reach': ['plank reach', 'plank arm reach', 'plank reach forward', 'plank armstrecken', 'stuetz arm reach'],
  'core-standing-dumbbell-side-bend': ['standing dumbbell side bend', 'dumbbell side bend', 'kurzhantel seitbeuge', 'oblique side bend', 'seitliche rumpfbeuge'],
  'core-standing-band-rotation': ['standing band rotation', 'band torso rotation', 'band trunk rotation', 'rumpfrotation band', 'rotation widerstandsband'],
  'core-body-saw': ['body saw', 'plank body saw', 'body saw plank', 'unterarmstuetz body saw', 'slider plank saw'],
  'core-bird-dog-crunch': ['bird dog crunch', 'bird dog knee elbow', 'bird dog crunches', 'vierfuessler crunch', 'diagonaler crunch bird dog'],
  'chest-standing-landmine-press': ['standing landmine chest press', 'landmine chest press', 'landmine brustpresse', 'schraeges landmine druecken', 'barbell landmine press brust'],
  'back-pendlay-row': ['pendlay row', 'dead stop row', 'rudern vom boden', 'langhantel pendlay row', 'dead stop barbell row'],
  'back-snatch-grip-deadlift': ['snatch grip deadlift', 'wide grip deadlift', 'breitgriff kreuzheben', 'snatch grip kreuzheben', 'weites kreuzheben'],
  'back-reverse-hyperextension': ['reverse hyperextension', 'reverse hyper', 'reverse hyperextension bank', 'umgekehrte hyperextension', 'hueftstreckung bank'],
  'shoulder-wall-angel': ['wall angel', 'wall angels', 'wand angel', 'schulter wand gleiten', 'wall mobility shoulder'],
  'arms-cable-reverse-curl': ['cable reverse curl', 'reverse cable curl', 'obergriff kabel curl', 'kabel reverse curl', 'unterarm kabel curl'],
  'arms-machine-preacher-curl': ['machine preacher curl', 'preacher curl machine', 'scottcurl maschine', 'bizepsmaschine preacher', 'maschinen preacher curl'],
  'arms-cable-wrist-curl': ['cable wrist curl', 'wrist curl cable', 'kabel handgelenk curl', 'unterarm kabel curl', 'forearm cable curl'],
  'chest-incline-pushup': ['incline push up', 'incline pushup', 'erhoehte liegestuetze', 'haende erhoeht pushup', 'bench push up'],
  'back-machine-pullover': ['machine pullover', 'pullover maschine', 'lat pullover machine', 'maschinen pullover', 'lat maschine pullover'],
  'shoulder-bent-over-rear-delt-row': ['bent over rear delt row', 'rear delt row dumbbell', 'vorgebeugtes rear delt rudern', 'hintere schulter rudern', 'wide elbow dumbbell row'],
  'shoulder-cable-face-pull-external-rotation': ['face pull external rotation', 'face pull with external rotation', 'cable face pull rotation', 'rotatoren face pull', 'high rope external rotation'],
  'legs-zercher-squat': ['zercher squat', 'zercher kniebeuge', 'langhantel zercher squat', 'front loaded squat', 'ellenbeugen kniebeuge'],
  'legs-box-squat': ['box squat', 'barbell box squat', 'kniebeuge zur box', 'box kniebeuge', 'squat zur bank'],
  'legs-single-leg-leg-press': ['single leg leg press', 'one leg leg press', 'einbeinige beinpresse', 'single leg press', 'einbeinige leg press'],
  'legs-belt-squat': ['belt squat', 'belt squat machine', 'guertel kniebeuge', 'belt squat maschine', 'hueftgurt squat'],
  'legs-kickstand-dumbbell-rdl': ['kickstand dumbbell rdl', 'kickstand rdl', 'b stance rdl', 'gestaffeltes kreuzheben kurzhantel', 'kickstand romanian deadlift'],
  'legs-seated-good-morning': ['seated good morning', 'sitzender good morning', 'barbell seated good morning', 'sitzender hueft hinge', 'seated hinge barbell'],
  'legs-single-leg-box-squat': ['single leg box squat', 'one leg box squat', 'einbeinige box squat', 'pistol squat box', 'single leg squat to box'],
  'core-hanging-windshield-wiper': ['hanging windshield wiper', 'hanging windshield wipers', 'haengende windshield wiper', 'haengende scheibenwischer', 'windshield wiper core'],
  'core-band-dead-bug-pulldown': ['band dead bug pulldown', 'dead bug band pulldown', 'band dead bug', 'dead bug mit band', 'anti extension band pulldown'],
  'core-dragon-flag': ['dragon flag', 'dragon flags', 'bench dragon flag', 'bodyweight dragon flag', 'advanced abs dragon flag'],
  'core-lying-windshield-wiper': ['lying windshield wiper', 'floor windshield wiper', 'liegende windshield wiper', 'liegende scheibenwischer', 'floor wipers core'],
  'core-plank-jack': ['plank jack', 'plank jacks', 'high plank jack', 'plank jumping jack', 'stuetz jumping jack'],
  'neck-chin-tuck': ['chin tuck', 'chin retraction', 'doppelkinn uebung', 'nacken retraktion'],
  'neck-isometric-flexion': ['isometric neck flexion', 'neck flexion isometric', 'isometrische nackenbeugung', 'stirn hand widerstand'],
  'neck-isometric-extension': ['isometric neck extension', 'neck extension isometric', 'isometrische nackenstreckung', 'hinterkopf hand widerstand'],
  'neck-isometric-lateral-flexion': ['isometric neck lateral flexion', 'neck side isometric', 'isometrische nacken seitbeuge', 'seitlicher nacken hand widerstand'],
  'neck-band-rotation': ['band neck rotation', 'neck rotation band', 'nacken rotation band', 'band resisted neck rotation'],
  'neck-isometric-rotation': ['isometric neck rotation', 'neck rotation isometric', 'isometrische nacken rotation', 'kopf rotation widerstand', 'nackenrotation hand'],
  'chest-decline-dumbbell-press': ['decline dumbbell press', 'decline db press', 'negativbank kurzhantel druecken', 'kurzhantel negativbankdruecken', 'lower chest dumbbell press'],
  'chest-incline-cable-fly': ['incline cable fly', 'incline cable flye', 'schraegbank kabel fly', 'low cable incline fly', 'upper chest cable fly'],
  'back-machine-high-row': ['machine high row', 'high row machine', 'maschinen high row', 'upper back high row', 'iso lateral high row'],
  'shoulder-cable-rear-delt-fly': ['cable rear delt fly', 'reverse cable fly', 'kabel reverse fly', 'hintere schulter kabel fly', 'rear delt cable flye'],
  'shoulder-dumbbell-l-raise': ['dumbbell l raise', 'l raise dumbbell', 'front lateral raise combo', 'kurzhantel l raise', 'front side raise'],
  'arms-cable-concentration-curl': ['cable concentration curl', 'one arm cable concentration curl', 'kabel konzentrationscurl', 'seated cable concentration curl', 'einarmiger kabel curl'],
  'arms-incline-hammer-curl': ['incline hammer curl', 'incline dumbbell hammer curl', 'schraegbank hammer curl', 'neutral grip incline curl', 'brachialis incline curl'],
  'arms-single-arm-cable-pushdown': ['single arm cable pushdown', 'one arm cable pushdown', 'einarmiges trizepsdruecken kabel', 'single arm triceps pushdown', 'one hand pushdown'],
  'legs-machine-glute-kickback': ['machine glute kickback', 'glute kickback machine', 'maschinen glute kickback', 'hip extension machine kickback', 'gesaess kickback maschine'],
  'legs-single-leg-leg-extension': ['single leg leg extension', 'one leg leg extension', 'einbeinige beinstreckung', 'single leg extension machine', 'unilateral leg extension'],
  'core-cable-side-bend': ['cable side bend', 'low cable side bend', 'kabel seitbeuge', 'standing cable side bend', 'oblique cable side bend'],
  'core-forearm-plank-leg-lift': ['forearm plank leg lift', 'plank leg lift', 'unterarmstuetz beinheben', 'forearm plank hip extension', 'plank glute lift'],
  'neck-incline-dumbbell-shrug': ['incline dumbbell shrug', 'chest supported dumbbell shrug', 'schraegbank kurzhantel shrug', 'incline bench shrug', 'trapezius incline shrug'],
  'arms-machine-dip': ['machine dip', 'dip machine', 'trizeps dip maschine', 'maschinen dip', 'assisted dip machine'],
  'arms-machine-triceps-extension': ['machine triceps extension', 'triceps extension machine', 'trizepsstrecken maschine', 'trizepsmaschine', 'machine triceps press'],
  'arms-rope-triceps-pushdown': ['rope triceps pushdown', 'rope pushdown', 'trizepsdruecken seil', 'seil pushdown', 'triceps rope pressdown'],
  'back-reverse-grip-lat-pulldown': ['reverse grip lat pulldown', 'underhand lat pulldown', 'untergriff latzug', 'latzug untergriff', 'supinated pulldown'],
  'back-v-bar-seated-cable-row': ['v bar seated cable row', 'close grip seated cable row', 'v griff kabelrudern', 'enges kabelrudern', 'seated row v handle'],
  'back-trap-bar-deadlift': ['trap bar deadlift', 'hex bar deadlift', 'trapbar kreuzheben', 'hexbar deadlift', 'neutral grip deadlift'],
  'shoulder-seated-dumbbell-lateral-raise': ['seated dumbbell lateral raise', 'seated lateral raise', 'sitzendes kurzhantel seitheben', 'sitzendes seitheben', 'dumbbell lateral raise seated'],
  'shoulder-cable-upright-row': ['cable upright row', 'upright row cable', 'aufrechtes rudern kabel', 'kabel upright row', 'kabelzug aufrechtes rudern'],
  'legs-wide-stance-leg-press': ['wide stance leg press', 'wide leg press', 'breite beinpresse', 'sumo leg press', 'leg press wide feet'],
  'legs-glute-ham-raise': ['glute ham raise', 'ghr', 'glute ham developer', 'beinbeuger ghd', 'glute ham curl'],
  'legs-smith-machine-calf-raise': ['smith machine calf raise', 'smith calf raise', 'wadenheben multipresse', 'smith wadenheben', 'standing calf raise smith'],
  'core-decline-sit-up': ['decline sit up', 'decline sit-up', 'negativbank sit up', 'schraegbank sit up', 'decline bench abs'],
  'core-captains-chair-knee-raise': ['captains chair knee raise', 'captain chair knee raise', 'roman chair knee raise', 'knieheben captain chair', 'dip station knee raise'],
  'core-seated-cable-rotation': ['seated cable rotation', 'seated torso cable rotation', 'sitzende kabelrotation', 'cable trunk rotation seated', 'sitzende rumpfrotation kabel'],
  'chest-smith-machine-incline-bench-press': ['smith machine incline bench press', 'incline smith press', 'smith schraegbankdruecken', 'schraegbank smith machine', 'upper chest smith press'],
  'back-single-arm-machine-row': ['single arm machine row', 'one arm machine row', 'einarmiges maschinenrudern', 'unilateral machine row', 'maschine rudern einarmig'],
  'back-deficit-deadlift': ['deficit deadlift', 'deficit kreuzheben', 'elevated deadlift', 'kreuzheben erhoeht', 'deadlift from deficit'],
  'shoulder-90-90-cable-external-rotation': ['90 90 cable external rotation', '90/90 cable external rotation', 'high cable external rotation', 'aussenrotation kabel 90 90', 'rotatorenmanschette kabel 90'],
  'shoulder-dumbbell-halo': ['dumbbell halo', 'kurzhantel halo', 'shoulder halo', 'halo rotation', 'schulter halo'],
  'arms-cable-lying-triceps-extension': ['cable lying triceps extension', 'lying cable triceps extension', 'kabel skull crusher', 'liegende trizepsstreckung kabel', 'cable triceps skull crusher'],
  'arms-seated-dumbbell-curl': ['seated dumbbell curl', 'sitzender kurzhantel curl', 'seated db curl', 'sitzende bizeps curls', 'strict seated curl'],
  'legs-donkey-calf-raise': ['donkey calf raise', 'donkey wadenheben', 'donkey calf machine', 'vorgebeugtes wadenheben', 'donkey calves'],
  'legs-standing-leg-curl-machine': ['standing leg curl machine', 'standing hamstring curl', 'stehender beinbeuger', 'standing leg curl', 'einbeiniger beinbeuger stehend'],
  'legs-machine-hip-thrust': ['machine hip thrust', 'hip thrust machine', 'maschinen hip thrust', 'glute drive machine', 'gefuehrter hip thrust'],
  'core-cable-russian-twist': ['cable russian twist', 'russian twist cable', 'kabel russian twist', 'kabel rumpfrotation', 'cable oblique twist'],
  'core-dumbbell-russian-twist': ['dumbbell russian twist', 'weighted russian twist', 'kurzhantel russian twist', 'russian twist mit gewicht', 'db oblique twist'],
  'chest-smith-machine-decline-bench-press': ['smith machine decline bench press', 'decline smith press', 'negativbank smith machine', 'smith negativbankdruecken', 'lower chest smith press'],
  'chest-single-arm-machine-press': ['single arm machine press', 'one arm chest press machine', 'einarmige brustpresse maschine', 'unilateral chest press machine', 'single arm chest press'],
  'back-close-grip-lat-pulldown': ['close grip lat pulldown', 'close grip pulldown', 'enger latzug', 'v grip lat pulldown', 'neutral grip close pulldown'],
  'back-seated-rope-cable-row': ['seated rope cable row', 'rope seated row', 'seil kabelrudern', 'cable row rope', 'rope handle row'],
  'shoulder-seated-barbell-press': ['seated barbell press', 'seated shoulder press barbell', 'sitzendes langhantel schulterdruecken', 'front barbell shoulder press seated', 'seated overhead press'],
  'shoulder-single-arm-dumbbell-press': ['single arm dumbbell press', 'one arm dumbbell shoulder press', 'einarmiges kurzhantel schulterdruecken', 'unilateral dumbbell press', 'single arm overhead press'],
  'arms-cable-preacher-curl': ['cable preacher curl', 'preacher cable curl', 'kabel preacher curl', 'cable scott curl', 'scottcurl kabel'],
  'arms-machine-biceps-curl': ['machine biceps curl', 'biceps curl machine', 'bizepsmaschine curl', 'maschinen curl', 'machine arm curl'],
  'legs-smith-machine-lunge': ['smith machine lunge', 'smith lunge', 'multipresse ausfallschritt', 'smith machine split lunge', 'guided bar lunge'],
  'legs-smith-machine-romanian-deadlift': ['smith machine romanian deadlift', 'smith machine rdl', 'smith rdl', 'rumänisches kreuzheben multipresse', 'smith hip hinge'],
  'core-cable-crunch-twist': ['cable crunch twist', 'oblique cable crunch', 'kabel crunch rotation', 'cable crunch with twist', 'kniender cable crunch twist'],
  'core-standing-cable-high-to-low-chop': ['standing cable high to low chop', 'high to low cable chop', 'kabel chop von oben nach unten', 'diagonal cable chop', 'standing cable wood chop high low'],
  'chest-barbell-floor-press': ['barbell floor press', 'floor press barbell', 'langhantel floor press', 'boden bankdruecken', 'barbell press from floor'],
  'chest-cable-crossover': ['cable crossover', 'cable cross over', 'kabel crossover', 'dual cable fly', 'standing cable chest crossover'],
  'back-single-arm-landmine-row': ['single arm landmine row', 'one arm landmine row', 'landmine rudern einarmig', 'landmine row', 'barbell sleeve row'],
  'back-wide-grip-seated-cable-row': ['wide grip seated cable row', 'wide cable row', 'breites kabelrudern sitzend', 'seated wide grip row', 'wide handle cable row'],
  'shoulder-behind-back-cable-lateral-raise': ['behind back cable lateral raise', 'behind the back cable lateral raise', 'seitheben kabel hinter dem ruecken', 'behind body cable raise', 'rear cable lateral raise'],
  'shoulder-90-90-cable-internal-rotation': ['90 90 cable internal rotation', '90/90 cable internal rotation', 'high cable internal rotation', 'innenrotation kabel 90 90', 'rotatorenmanschette innenrotation 90'],
  'arms-cross-body-cable-curl': ['cross body cable curl', 'diagonal cable curl', 'kabel curl quer vor dem koerper', 'cable hammer curl across body', 'single handle cross body curl'],
  'arms-rope-overhead-triceps-extension': ['rope overhead triceps extension', 'cable rope overhead triceps extension', 'seil ueberkopf trizepsstrecken', 'overhead rope extension', 'cable overhead rope triceps'],
  'legs-landmine-squat': ['landmine squat', 'landmine kniebeuge', 'barbell landmine squat', 'landmine goblet squat', 'angled barbell squat'],
  'legs-dumbbell-step-up': ['dumbbell step up', 'db step up', 'kurzhantel step up', 'weighted step up', 'dumbbell box step up'],
  'core-landmine-rainbow': ['landmine rainbow', 'landmine 180', 'barbell landmine 180', 'landmine rotation side to side', 'landmine oblique rainbow'],
  'core-standing-cable-low-to-high-chop': ['standing cable low to high chop', 'low to high cable chop', 'cable lift standing', 'kabel chop von unten nach oben', 'diagonal cable lift'],
  'chest-single-arm-cable-fly': ['single arm cable fly', 'one arm cable fly', 'einarmiger cable fly', 'einarmiger kabel fly', 'unilateral cable fly'],
  'chest-single-arm-machine-fly': ['single arm machine fly', 'one arm machine fly', 'einarmiger maschinen fly', 'unilateral pec deck', 'einarmige fly maschine'],
  'back-dumbbell-seal-row': ['dumbbell seal row', 'seal row dumbbells', 'brustgestuetztes kurzhantelrudern', 'chest supported dumbbell row flat bench', 'seal row'],
  'back-smith-machine-row': ['smith machine row', 'smith row', 'multipresse rudern', 'smith machine bent over row', 'gefuehrtes rudern'],
  'shoulder-barbell-front-raise': ['barbell front raise', 'langhantel frontheben', 'frontheben langhantel', 'barbell shoulder front raise', 'front raise barbell'],
  'shoulder-band-y-raise': ['band y raise', 'resistance band y raise', 'band y-raise', 'y raise band', 'schulter y raise band'],
  'arms-dumbbell-pjr-pullover': ['dumbbell pjr pullover', 'pjr pullover dumbbell', 'kurzhantel pjr pullover', 'pjr triceps extension', 'dumbbell triceps pullover'],
  'arms-incline-cable-triceps-extension': ['incline cable triceps extension', 'cable incline triceps extension', 'schraegbank trizepsstrecken kabel', 'incline cable skull crusher', 'triceps extension incline cable'],
  'legs-smith-machine-split-squat': ['smith machine split squat', 'smith split squat', 'multipresse split squat', 'smith machine static lunge', 'guided split squat'],
  'legs-cable-front-squat': ['cable front squat', 'front squat cable', 'kabel front squat', 'kabel kniebeuge vorne', 'low cable squat'],
  'core-high-plank-knee-to-elbow': ['high plank knee to elbow', 'plank knee to elbow', 'knee to elbow plank', 'plank oblique knee drive', 'hoher plank knie ellbogen'],
  'core-hanging-oblique-knee-raise': ['hanging oblique knee raise', 'hanging side knee raise', 'diagonal hanging knee raise', 'haengendes schraeges knieheben', 'oblique hanging knee raise'],
  'chest-assisted-machine-dip': ['assisted machine chest dip', 'assisted chest dip', 'brust dip maschine', 'unterstuetzter dip', 'dip maschine brust'],
  'chest-clap-pushup': ['clap push up', 'clap pushup', 'klatsch liegestuetz', 'plyo push up', 'explosive liegestuetz'],
  'back-archer-pullup': ['archer pull up', 'archer pullup', 'bogenschuetzen klimmzug', 'wide archer pull up', 'einarmige klimmzug vorstufe'],
  'back-cable-kayak-row': ['cable kayak row', 'kayak row', 'kabel kayak row', 'diagonales kabelrudern', 'rotierendes kabelrudern'],
  'shoulder-landmine-lateral-raise': ['landmine lateral raise', 'landmine seitheben', 'landmine side raise', 'seitheben landmine', 'angled bar lateral raise'],
  'shoulder-dumbbell-cuban-press': ['dumbbell cuban press', 'cuban press', 'cuban rotation press', 'kurzhantel cuban press', 'rotatoren press'],
  'arms-band-hammer-curl': ['band hammer curl', 'resistance band hammer curl', 'hammer curl band', 'band hammercurl', 'neutralgriff band curl'],
  'arms-dumbbell-incline-triceps-extension': ['incline dumbbell triceps extension', 'dumbbell incline triceps extension', 'schraegbank trizepsstrecken kurzhantel', 'incline db skull crusher', 'kurzhantel trizeps schraegbank'],
  'legs-cable-deadlift': ['cable deadlift', 'kabel deadlift', 'kabelzug kreuzheben', 'low cable deadlift', 'kabel hinge'],
  'legs-glute-bridge-march': ['glute bridge march', 'bridge march', 'glute bridge marsch', 'hueftbruecke marsch', 'marching glute bridge'],
  'core-cable-standing-crunch': ['standing cable crunch', 'cable standing crunch', 'stehender kabel crunch', 'standing rope crunch', 'bauch kabel stehend'],
  'core-band-seated-twist': ['band seated twist', 'seated band twist', 'sitzende bandrotation', 'band rumpfrotation sitzend', 'resistance band seated twist'],
  'chest-pseudo-planche-pushup': ['pseudo planche push up', 'pseudo planche pushup', 'planche lean push up', 'planche liegestuetz', 'vorwaerts gelehnter pushup'],
  'chest-landmine-floor-press': ['landmine floor press', 'bodenpresse landmine', 'one arm landmine floor press', 'landmine chest press floor', 'schraeges landmine pressen boden'],
  'back-incline-dumbbell-row': ['incline dumbbell row', 'incline db row', 'schraegbank kurzhantel rudern', 'chest supported incline row', 'brustgestuetztes kurzhantelrudern'],
  'back-cable-high-row': ['cable high row', 'high cable row', 'hohes kabelrudern', 'upper back cable high row', 'kabel high row'],
  'shoulder-prone-w-raise': ['prone w raise', 'w raise', 'bauchlage w raise', 'prone w', 'rotatoren w raise'],
  'shoulder-leaning-dumbbell-lateral-raise': ['leaning dumbbell lateral raise', 'leaning db lateral raise', 'angelehntes seitheben kurzhantel', 'lean away dumbbell lateral raise', 'dumbbell lean lateral raise'],
  'arms-barbell-jm-press': ['jm press', 'barbell jm press', 'langhantel jm press', 'triceps jm press', 'jm press trizeps'],
  'arms-dumbbell-waiter-curl': ['waiter curl', 'dumbbell waiter curl', 'waiter curls', 'kurzhantel waiter curl', 'plate grip dumbbell curl'],
  'legs-dumbbell-front-rack-reverse-lunge': ['dumbbell front rack reverse lunge', 'front rack reverse lunge dumbbell', 'kurzhantel reverse lunge front rack', 'front rack ausfallschritt rueckwaerts', 'db front rack lunge'],
  'legs-cable-lateral-lunge': ['cable lateral lunge', 'lateral lunge cable', 'seitlicher ausfallschritt kabel', 'cable side lunge', 'adductor cable lateral lunge'],
  'core-plank-to-pushup': ['plank to push up', 'plank to pushup', 'up down plank', 'unterarmstuetz in liegestuetz', 'forearm to high plank'],
  'legs-dumbbell-suitcase-deadlift': ['dumbbell suitcase deadlift', 'suitcase deadlift', 'one arm dumbbell deadlift', 'einarmiger kurzhantel deadlift', 'koffer kreuzheben'],
  'chest-reverse-grip-bench-press': ['reverse grip bench press', 'reverse-grip bench press', 'untergriff bankdruecken', 'reverse bench press', 'upper chest reverse grip'],
  'chest-band-resisted-pushup': ['band resisted push up', 'band resisted pushup', 'band push up', 'pushup mit band', 'widerstandsband liegestuetz'],
  'back-sternum-pullup': ['sternum pull up', 'sternum pullup', 'chest to bar pull up', 'brust zur stange klimmzug', 'high pull up'],
  'back-lying-cable-pullover': ['lying cable pullover', 'cable pullover lying', 'liegender kabel pullover', 'cable lat pullover bench', 'kabel ueberzug liegend'],
  'shoulder-cable-scarecrow': ['cable scarecrow', 'scarecrow external rotation', 'cable external rotation scarecrow', 'kabel scarecrow', 'rotatoren scarecrow'],
  'shoulder-dumbbell-powell-raise': ['dumbbell powell raise', 'powell raise', 'powell raise dumbbell', 'rear delt powell raise', 'kurzhantel powell raise'],
  'arms-cable-drag-curl': ['cable drag curl', 'drag curl cable', 'kabel drag curl', 'bizeps drag curl kabel', 'cable body drag curl'],
  'arms-dumbbell-rolling-triceps-extension': ['dumbbell rolling triceps extension', 'rolling triceps extension', 'rolling dumbbell extension', 'rollende trizepsstreckung', 'rolling db triceps'],
  'legs-cable-reverse-lunge': ['cable reverse lunge', 'reverse lunge cable', 'kabel reverse lunge', 'rueckwaerts ausfallschritt kabel', 'cable step back lunge'],
  'legs-dumbbell-cossack-squat': ['dumbbell cossack squat', 'cossack squat dumbbell', 'goblet cossack squat', 'kurzhantel cossack squat', 'seitliche tiefe kniebeuge'],
  'core-kneeling-band-crunch': ['kneeling band crunch', 'band kneeling crunch', 'kniender band crunch', 'band crunch high anchor', 'resistance band crunch'],
  'core-hollow-rock': ['hollow rock', 'hollow body rock', 'hollow rocks', 'hollow schaukeln', 'bauch hollow rock'],
  'chest-hindu-pushup': ['hindu push up', 'hindu pushup', 'dive bomber push up', 'dive bomber liegestuetz', 'yoga push up'],
  'chest-spiderman-pushup': ['spiderman push up', 'spiderman pushup', 'push up knee to elbow', 'liegestuetz knie ellbogen', 'spider pushup'],
  'back-commando-pullup': ['commando pull up', 'commando pullup', 'side to side pull up', 'klimmzug seitlich zur stange', 'neutral grip alternating pullup'],
  'back-single-arm-cable-straight-arm-pulldown': ['single arm straight arm pulldown', 'one arm straight arm pulldown', 'einarmiger gestreckter latzug', 'single arm cable pullover', 'lat isolation one arm cable'],
  'shoulder-cable-cross-body-rear-delt-fly': ['cross body rear delt fly', 'cable cross body rear delt', 'rear delt cable fly cross body', 'hintere schulter kabel quer', 'einarmiger rear delt fly kabel'],
  'shoulder-dumbbell-iron-cross': ['dumbbell iron cross', 'iron cross raise', 'kurzhantel iron cross', 't hold dumbbell raise', 'isometric lateral raise'],
  'arms-cable-spider-curl': ['cable spider curl', 'spider curl cable', 'schraegbank cable curl', 'kabel spider curl', 'chest supported cable curl'],
  'arms-bodyweight-triceps-extension': ['bodyweight triceps extension', 'triceps extension bodyweight', 'bodyweight skull crusher', 'eigengewicht trizepsstreckung', 'bar triceps extension'],
  'legs-cyclist-squat': ['cyclist squat', 'heel elevated squat', 'heels elevated squat', 'slant board squat', 'quadrizeps kniebeuge fersen erhoeht'],
  'legs-landmine-romanian-deadlift': ['landmine romanian deadlift', 'landmine rdl', 'landmine hinge', 'landmine rumaenisches kreuzheben', 'angled barbell rdl'],
  'core-cable-pallof-rotation': ['cable pallof rotation', 'pallof rotation cable', 'standing cable rotation pallof', 'anti rotation with rotation', 'kabel pallof rotation'],
  'core-oblique-v-up': ['oblique v up', 'side v up', 'side jackknife', 'seitlicher v up', 'seitliches klappmesser'],
  'chest-decline-dumbbell-fly': ['decline dumbbell fly', 'decline db fly', 'negative bench dumbbell fly', 'kurzhantel fly negativbank', 'untere brust fly'],
  'chest-one-arm-pushup': ['one arm push up', 'one arm pushup', 'single arm pushup', 'einarmige liegestuetz', 'einarmige liegestuetze'],
  'back-wide-grip-pullup': ['wide grip pull up', 'wide grip pullup', 'wide overhand pull up', 'breiter klimmzug', 'breiter obergriff klimmzug'],
  'back-kneeling-straight-arm-pulldown': ['kneeling straight arm pulldown', 'kneeling cable pullover', 'kneeling lat pulldown straight arm', 'kniender straight arm pulldown', 'kniender kabel pullover'],
  'shoulder-dumbbell-around-the-world': ['dumbbell around the world', 'around the world raise', 'shoulder around the world', 'kurzhantel around the world', 'schulter kreisheben'],
  'shoulder-dumbbell-upright-row': ['dumbbell upright row', 'upright row dumbbell', 'db upright row', 'aufrechtes rudern kurzhantel', 'kurzhantel upright row'],
  'arms-ez-bar-preacher-curl': ['ez bar preacher curl', 'sz preacher curl', 'preacher curl ez bar', 'sz stange preacher curl', 'scott curl sz'],
  'arms-cable-incline-curl': ['cable incline curl', 'incline cable curl', 'low cable incline curl', 'schraegbank cable curl', 'kabel incline curl'],
  'legs-landmine-reverse-lunge': ['landmine reverse lunge', 'reverse lunge landmine', 'landmine step back lunge', 'landmine rueckwaerts ausfallschritt', 'angled barbell reverse lunge'],
  'legs-heel-elevated-goblet-squat': ['heel elevated goblet squat', 'heels elevated goblet squat', 'goblet cyclist squat', 'goblet squat slant board', 'kurzhantel kniebeuge fersen erhoeht'],
  'core-reverse-plank': ['reverse plank', 'back plank', 'rueckwaertiger plank', 'reverse plank hold', 'posterior plank'],
  'neck-prone-neck-extension': ['prone neck extension', 'lying neck extension', 'bench neck extension', 'nackenstreckung bauchlage', 'bodyweight neck extension'],
  'chest-incline-cable-press': ['incline cable press', 'incline cable chest press', 'low cable incline press', 'schraegbank kabelpresse', 'kabel schraegbank druecken'],
  'back-underhand-seated-cable-row': ['underhand seated cable row', 'supinated seated row', 'seated cable row underhand', 'sitzendes kabelrudern untergriff', 'untergriff kabelrudern'],
  'back-band-pullover': ['band pullover', 'resistance band pullover', 'lying band pullover', 'band ueberzug', 'lat pullover band'],
  'shoulder-half-kneeling-landmine-press': ['half kneeling landmine press', 'landmine press half kneeling', 'kneeling landmine shoulder press', 'halb kniend landmine press', 'landmine schulterdruecken kniend'],
  'shoulder-band-front-raise': ['band front raise', 'resistance band front raise', 'front raise band', 'frontheben band', 'schulter frontheben band'],
  'arms-single-arm-dumbbell-preacher-curl': ['single arm dumbbell preacher curl', 'one arm preacher curl dumbbell', 'single arm scott curl', 'einarmiger preacher curl', 'einarmiger kurzhantel scott curl'],
  'arms-dumbbell-cross-body-triceps-extension': ['dumbbell cross body triceps extension', 'cross body dumbbell extension', 'lying cross body triceps extension', 'kurzhantel cross body trizeps', 'diagonale trizepsstreckung'],
  'legs-barbell-hip-thrust': ['barbell hip thrust', 'hip thrust barbell', 'langhantel hip thrust', 'glute hip thrust barbell', 'barbell glute thrust'],
  'legs-dumbbell-lateral-lunge': ['dumbbell lateral lunge', 'lateral lunge dumbbell', 'side lunge dumbbells', 'seitlicher ausfallschritt kurzhantel', 'kurzhantel side lunge'],
  'legs-single-leg-wall-sit': ['single leg wall sit', 'one leg wall sit', 'single leg wall squat hold', 'einbeiniger wall sit', 'wand sit einbeinig'],
  'core-long-lever-plank': ['long lever plank', 'long lever forearm plank', 'extended plank elbows forward', 'langer hebel plank', 'unterarmstuetz langer hebel'],
  'neck-side-lying-neck-lateral-flexion': ['side lying neck lateral flexion', 'side lying neck side raise', 'lying neck lateral flexion', 'seitliche nackenbeugung seitenlage', 'side neck raise bodyweight'],
  'chest-incline-machine-press': ['incline machine press', 'machine incline chest press', 'upper chest machine press', 'schraegbank maschinenpresse', 'maschine obere brust'],
  'chest-decline-machine-press': ['decline machine press', 'machine decline chest press', 'lower chest machine press', 'negativbank maschinenpresse', 'maschine untere brust'],
  'back-neutral-grip-pullup': ['neutral grip pull up', 'neutral grip pullup', 'parallel grip pull up', 'klimmzug neutralgriff', 'paralleler klimmzug'],
  'back-gorilla-row': ['gorilla row', 'dumbbell gorilla row', 'alternating dumbbell row from floor', 'gorilla rudern', 'kurzhantel gorilla row'],
  'back-feet-elevated-inverted-row': ['feet elevated inverted row', 'inverted row feet elevated', 'bodyweight row feet on bench', 'inverted row fuesse erhoeht', 'rudern unter stange fuesse erhoeht'],
  'arms-seated-overhead-dumbbell-triceps-extension': ['seated overhead dumbbell triceps extension', 'overhead dumbbell triceps extension seated', 'two hand dumbbell triceps extension', 'sitzende ueberkopf trizepsstreckung', 'kurzhantel ueberkopf trizeps'],
  'arms-barbell-reverse-wrist-curl': ['barbell reverse wrist curl', 'reverse wrist curl barbell', 'forearm extensor curl', 'langhantel reverse wrist curl', 'unterarmstreckung langhantel'],
  'legs-pendulum-squat': ['pendulum squat', 'pendulum squat machine', 'pendulum machine squat', 'pendulum kniebeuge', 'pendulum squat maschine'],
  'core-v-sit-hold': ['v sit hold', 'v hold', 'boat hold', 'v sit halten', 'v sit rumpf halten'],
  'core-plank-dumbbell-drag': ['plank dumbbell drag', 'plank drag through', 'dumbbell plank pull through', 'plank kurzhantel ziehen', 'anti rotation plank drag'],
  'core-side-plank-crunch': ['side plank crunch', 'side plank knee to elbow', 'side plank oblique crunch', 'seitstuetz crunch', 'side plank knie ellbogen'],
  'neck-seated-neck-rotation': ['seated neck rotation', 'neck rotation seated', 'unloaded neck rotation', 'nackenrotation sitzend', 'kopfrotation sitzend'],
  'chest-single-arm-dumbbell-fly': ['single arm dumbbell fly', 'one arm dumbbell fly', 'einarmiger kurzhantel fly', 'unilateral dumbbell fly', 'single arm chest fly'],
  'back-underhand-inverted-row': ['underhand inverted row', 'supinated inverted row', 'inverted row underhand', 'untergriff inverted row', 'bodyweight row untergriff'],
  'back-chest-supported-cable-row': ['chest supported cable row', 'incline bench cable row', 'cable row chest supported', 'brustgestuetztes kabelrudern', 'schraegbank kabelrudern'],
  'shoulder-cable-shoulder-press': ['cable shoulder press', 'cable overhead press', 'kabel schulterdruecken', 'shoulder press cable', 'standing cable press'],
  'shoulder-plate-front-raise': ['plate front raise', 'weight plate front raise', 'frontheben scheibe', 'scheiben frontheben', 'plate shoulder raise'],
  'arms-lying-cable-biceps-curl': ['lying cable biceps curl', 'lying cable curl', 'supine cable curl', 'liegender kabelcurl', 'bizeps curl liegend kabel'],
  'legs-leg-press-calf-raise': ['leg press calf raise', 'calf raise leg press', 'wadenheben beinpresse', 'beinpresse wadenheben', 'machine calf press'],
  'legs-barbell-standing-calf-raise': ['barbell standing calf raise', 'standing calf raise barbell', 'langhantel wadenheben', 'wadenheben langhantel', 'barbell calf raise'],
  'legs-single-leg-seated-calf-raise': ['single leg seated calf raise', 'one leg seated calf raise', 'einbeiniges sitzendes wadenheben', 'single leg dumbbell calf raise seated', 'seated calf raise one leg'],
  'core-seated-knee-tuck': ['seated knee tuck', 'bench knee tuck', 'seated tuck crunch', 'sitzender knee tuck', 'bank knie tuck'],
  'core-tuck-l-sit-hold': ['tuck l sit hold', 'tuck l-sit', 'parallette tuck hold', 'tuck l sit halten', 'l sit tuck hold'],
  'neck-prone-neck-rotation': ['prone neck rotation', 'lying neck rotation', 'bench neck rotation', 'nackenrotation bauchlage', 'kopfrotation bauchlage'],
  'shoulder-plate-bus-driver': ['plate bus driver', 'bus driver exercise', 'weight plate bus driver', 'scheibe lenkrad', 'schulter bus driver'],
  'shoulder-band-overhead-press': ['band overhead press', 'band shoulder press', 'widerstandsband schulterdruecken', 'schulterdruecken band', 'standing band press'],
  'arms-reverse-preacher-curl': ['reverse preacher curl', 'overhand preacher curl', 'ez bar reverse preacher curl', 'obergriff preacher curl', 'reverse scott curl'],
  'arms-wrist-roller': ['wrist roller', 'forearm roller', 'unterarm roller', 'wrist roll', 'handgelenk roller'],
  'legs-sled-push': ['sled push', 'prowler push', 'schlitten schieben', 'push sled', 'sled drive'],
  'legs-sled-drag': ['sled drag', 'backward sled drag', 'reverse sled drag', 'schlitten rueckwaerts ziehen', 'sled pull backwards'],
  'legs-barbell-step-up': ['barbell step up', 'barbell step-up', 'langhantel step up', 'aufsteiger langhantel', 'box step up barbell'],
  'legs-barbell-overhead-squat': ['overhead squat', 'barbell overhead squat', 'ueberkopfkniebeuge', 'langhantel overhead squat', 'snatch grip squat'],
  'core-hanging-toes-to-bar': ['toes to bar', 'hanging toes to bar', 'haengendes zehen zur stange', 'toes-to-bar', 'strict toes to bar'],
  'core-captains-chair-straight-leg-raise': ['captains chair straight leg raise', 'captain chair leg raise', 'roman chair straight leg raise', 'gestrecktes beinheben captain chair', 'dip station straight leg raise'],
  'core-crab-toe-touch': ['crab toe touch', 'crab reach toe touch', 'reverse tabletop toe touch', 'crab toe taps', 'krabben toe touch'],
  'core-stir-the-pot': ['stir the pot', 'stability ball stir the pot', 'swiss ball plank circles', 'plank ball circles', 'stability ball plank'],
  'back-barbell-clean-pull': ['barbell clean pull', 'clean pull', 'clean high pull', 'langhantel clean pull', 'zug eng clean pull'],
  'core-barbell-rollout': ['barbell rollout', 'barbell ab rollout', 'langhantel rollout', 'rollout mit langhantel', 'barbell core rollout'],
  'core-cable-resisted-dead-bug': ['cable resisted dead bug', 'cable dead bug', 'dead bug cable', 'kabel dead bug', 'dead bug kabelzug'],
  'core-stability-ball-pike': ['stability ball pike', 'swiss ball pike', 'ball pike', 'pike auf stabilitaetsball', 'gym ball pike'],
  'core-stability-ball-rollout': ['stability ball rollout', 'swiss ball rollout', 'gym ball rollout', 'rollout auf stabilitaetsball', 'ball rollout core'],
  'legs-stability-ball-hamstring-curl': ['stability ball hamstring curl', 'swiss ball leg curl', 'gym ball hamstring curl', 'beinbeuger stabilitaetsball', 'ball hamstring curl'],
  'legs-barbell-hack-squat': ['barbell hack squat', 'free hack squat', 'hack squat barbell', 'langhantel hack squat', 'freie hackenschmidt kniebeuge'],
  'legs-dumbbell-thruster': ['dumbbell thruster', 'kurzhantel thruster', 'dumbbell squat to press', 'kurzhantel squat press', 'thruster kurzhanteln'],
  'legs-barbell-thruster': ['barbell thruster', 'langhantel thruster', 'barbell squat to press', 'front squat to press', 'thruster langhantel'],
  'shoulder-barbell-push-jerk': ['barbell push jerk', 'push jerk', 'langhantel push jerk', 'ueberkopf stoss', 'dip drive overhead'],
  'shoulder-prone-i-raise': ['prone i raise', 'prone i-raise', 'lying i raise', 'bauchlage i raise', 'unterer trapez i raise'],
  'shoulder-sots-press': ['sots press', 'sotts press', 'press in squat', 'schulterdruecken tiefe kniebeuge', 'sots press langhantel'],
  'chest-svend-press': ['svend press', 'plate press', 'weight plate press', 'scheiben press', 'brust scheibe druecken'],
  'back-two-arm-dumbbell-row': ['two arm dumbbell row', 'two-arm dumbbell row', 'beidarmiges kurzhantelrudern', 'dumbbell bent over row both arms', 'kurzhantelrudern beidarmig'],
  'back-dumbbell-shrug': ['dumbbell shrug', 'kurzhantel shrug', 'dumbbell shrugs', 'schulterheben kurzhanteln', 'trapez kurzhantel'],
  'back-machine-low-row': ['machine low row', 'low row machine', 'low row maschine', 'maschinen low row', 'plate loaded low row'],
  'shoulder-bradford-press': ['bradford press', 'barbell bradford press', 'front to back press', 'langhantel bradford press', 'press vor und hinter kopf'],
  'shoulder-barbell-z-press': ['barbell z press', 'z-press barbell', 'langhantel z press', 'sitzendes schulterdruecken boden', 'floor seated barbell press'],
  'legs-single-leg-hamstring-curl-machine': ['single leg hamstring curl machine', 'single-leg leg curl machine', 'einbeiniger beinbeuger maschine', 'single leg lying leg curl', 'einbeiniger leg curl'],
  'legs-box-jump': ['box jump', 'plyo box jump', 'sprung auf box', 'kasten sprung', 'boxsprung'],
  'legs-band-squat': ['band squat', 'resistance band squat', 'widerstandsband kniebeuge', 'band kniebeuge', 'squat mit band'],
  'core-cable-reverse-crunch': ['cable reverse crunch', 'reverse crunch cable', 'kabel reverse crunch', 'low cable reverse crunch', 'reverse crunch kabelzug'],
  'core-bear-plank-kick-through': ['bear plank kick through', 'bear kick through', 'kick through core', 'bear plank rotation', 'rotierender bear plank'],
  'core-plank-to-side-plank': ['plank to side plank', 'forearm plank to side plank', 'plank rotation side plank', 'unterarmstuetz zu seitstuetz', 'seitstuetz wechsel'],
  'core-cable-judo-flip': ['cable judo flip', 'judo flip cable', 'diagonal cable crunch pull', 'rotation kabelzug diagonal', 'kabel judo flip'],
  'core-cable-seated-twist': ['cable seated twist', 'seated cable twist', 'sitzende kabelrotation', 'sitzender cable twist', 'kabel twist sitzend'],
  'core-band-standing-twisting-crunch': ['band standing twisting crunch', 'standing band twist crunch', 'stehender band crunch twist', 'band rotation crunch', 'diagonaler band crunch'],
  'core-band-kneeling-twisting-crunch': ['band kneeling twisting crunch', 'kneeling band twist crunch', 'kniender band crunch twist', 'band oblique crunch kneeling', 'diagonaler kniender band crunch'],
  'legs-band-pull-through': ['band pull through', 'resistance band pull through', 'band hueftstreckung', 'band hinge glutes', 'pull through band'],
  'legs-barbell-jump-squat': ['barbell jump squat', 'langhantel jump squat', 'sprungkniebeuge langhantel', 'weighted jump squat', 'explosive squat barbell'],
  'legs-cable-standing-hip-extension': ['cable standing hip extension', 'standing cable hip extension', 'kabel hueftstreckung stehend', 'cable glute kickback straight leg', 'standing glute extension cable'],
  'back-band-assisted-pullup': ['band assisted pull up', 'band assisted pullup', 'klimmzug mit band', 'band assisted chin up', 'pull up band support'],
  'back-band-one-arm-twisting-seated-row': ['band one arm twisting seated row', 'one arm band seated row twist', 'einarmiges bandrudern sitzend rotation', 'band row with rotation', 'twisting seated band row'],
  'chest-cable-seated-chest-press': ['cable seated chest press', 'seated cable chest press', 'sitzende kabel brustpresse', 'cable bench chest press seated', 'kabel brustdruecken sitzend'],
  'shoulder-band-reverse-fly': ['band reverse fly', 'resistance band reverse fly', 'vorgebeugte band reverse fly', 'rear delt band fly', 'band rear delt raise'],
  'arms-cable-rope-lying-triceps-extension': ['cable rope lying triceps extension', 'rope lying triceps extension cable', 'liegende seil trizepsstreckung kabel', 'rope skull crusher cable', 'lying cable rope triceps'],
  'chest-band-one-arm-twisting-chest-press': ['band one arm twisting chest press', 'one arm band chest press twist', 'einarmiges band brustdruecken rotation', 'rotierender band press brust', 'resistance band twisting press'],
  'shoulder-band-twisting-overhead-press': ['band twisting overhead press', 'one arm band overhead press twist', 'band schulterdruecken rotation', 'rotierendes band overhead press', 'band shoulder press twist'],
  'back-band-kneeling-one-arm-pulldown': ['band kneeling one arm pulldown', 'kneeling band lat pulldown one arm', 'kniender einarmiger band latzug', 'band one arm pulldown', 'latzug band kniend'],
  'back-band-shrug': ['band shrug', 'resistance band shrug', 'schulterheben band', 'trapez band shrug', 'band traps shrug'],
  'legs-band-step-up': ['band step up', 'resistance band step up', 'step up mit band', 'band box step up', 'band kasten step up'],
  'legs-band-single-leg-split-squat': ['band single leg split squat', 'band split squat', 'split squat mit band', 'resistance band lunge squat', 'band ausfallschritt squat'],
  'legs-band-bent-over-hip-extension': ['band bent over hip extension', 'band hip extension bent over', 'vorgebeugte band hueftstreckung', 'band glute kickback bent over', 'band gesaess hueftstreckung'],
  'core-band-vertical-pallof-press': ['band vertical pallof press', 'vertical pallof press band', 'pallof press vertikal band', 'anti rotation band overhead', 'vertikale anti rotation band'],
  'core-band-bicycle-crunch': ['band bicycle crunch', 'resistance band bicycle crunch', 'bicycle crunch mit band', 'band diagonal crunch', 'band fahrrad crunch'],
  'core-cable-twist-up-down': ['cable twist up down', 'cable high low twist', 'kabel rotation hoch tief', 'diagonal cable twist', 'kabelzug twist diagonal'],
  'back-cable-palm-rotational-row': ['cable palm rotational row', 'rotational cable row', 'kabelrudern handrotation', 'einarmiges kabelrudern rotation hand', 'cable row palm rotation'],
  'chest-cable-decline-one-arm-press': ['cable decline one arm press', 'one arm decline cable press', 'einarmiges kabel brustdruecken abwaerts', 'low chest cable press one arm', 'decline cable chest press'],
  'core-front-plank-with-twist': ['front plank with twist', 'plank with twist', 'high plank rotation', 'plank rotation', 'frontstuetz rotation'],
  'core-lunge-with-twist': ['lunge with twist', 'ausfallschritt rotation', 'twisting lunge', 'bodyweight lunge twist', 'rotierender ausfallschritt'],
  'core-hanging-straight-twisting-leg-hip-raise': ['hanging straight twisting leg hip raise', 'hanging twisting leg raise', 'haengendes beinheben rotation', 'twisting hanging leg raise', 'oblique hanging leg raise'],
  'core-band-alternating-v-up': ['band alternating v up', 'alternating v up with band', 'band v up diagonal', 'v up mit band', 'diagonaler band v up'],
  'core-band-assisted-wheel-rollout': ['band assisted wheel rollout', 'band assisted ab wheel', 'ab wheel mit band', 'band rollout', 'assisted ab wheel rollout'],
  'legs-band-squat-row': ['band squat row', 'resistance band squat row', 'kniebeuge rudern band', 'band squat to row', 'squat row mit band'],
  'back-cable-standing-twist-row-vbar': ['cable standing twist row v bar', 'standing cable twist row', 'v bar cable twist row', 'rotierendes kabelrudern v griff', 'standing twist row cable'],
  'back-cable-twisting-pull': ['cable twisting pull', 'twisting cable pull', 'diagonal cable pull back', 'rotierender kabelzug ruecken', 'cable pull with rotation'],
  'back-cable-squat-row-rope': ['cable squat row rope', 'squat row with rope cable', 'kabel squat row seil', 'rope cable squat row', 'cable row from squat'],
  'legs-dumbbell-contralateral-forward-lunge': ['dumbbell contralateral forward lunge', 'contralateral dumbbell lunge', 'kurzhantel ausfallschritt gegengleich', 'offset dumbbell lunge', 'anti rotation dumbbell lunge'],
  'shoulder-dumbbell-alternate-side-press': ['dumbbell alternate side press', 'alternating dumbbell shoulder press', 'abwechselndes kurzhantel schulterdruecken', 'alternate side press dumbbell', 'alternating overhead press'],
  'core-barbell-side-bend': ['barbell side bend', 'langhantel seitbeuge', 'side bend barbell', 'barbell oblique bend', 'seitbeuge mit langhantel'],
  'arms-band-alternating-biceps-curl': ['band alternating biceps curl', 'alternating band curl', 'abwechselnder band bizepscurl', 'band curl einarmig abwechselnd', 'resistance band alternating curl'],
  'back-band-close-grip-pulldown': ['band close grip pulldown', 'close grip band lat pulldown', 'enger band latzug', 'band latzug eng', 'resistance band close pulldown'],
  'back-dumbbell-palm-rotational-bent-over-row': ['dumbbell palm rotational bent over row', 'rotational dumbbell row', 'kurzhantel rudern handrotation', 'bent over row palm rotation', 'dumbbell row with rotation'],
  'chest-dumbbell-decline-twist-fly': ['dumbbell decline twist fly', 'decline dumbbell twist fly', 'negativbank fly rotation', 'decline fly wrist rotation', 'dumbbell twist fly lower chest'],
  'core-band-jack-knife-sit-up': ['band jack knife sit up', 'band jackknife situp', 'jackknife sit up mit band', 'band v sit up', 'band assisted jackknife'],
  'core-barbell-standing-twist': ['barbell standing twist', 'standing barbell twist', 'langhantel rotation stehend', 'rumpfrotation langhantel', 'barbell torso rotation'],
  'core-cable-russian-twists-on-stability-ball': ['cable russian twists on stability ball', 'stability ball cable russian twist', 'kabel russian twist gym ball', 'kabelrotation auf ball', 'swiss ball cable twist'],
  'core-twisted-leg-raise': ['twisted leg raise', 'rotierendes beinheben', 'lying twisted leg raise', 'beinheben rotation liegend', 'oblique leg raise floor'],
  'legs-band-lying-hip-internal-rotation': ['band lying hip internal rotation', 'lying band hip rotation', 'huefte innenrotation band liegend', 'band internal hip rotation', 'miniband hip rotation lying'],
  'legs-band-stiff-leg-deadlift': ['band stiff leg deadlift', 'resistance band stiff leg deadlift', 'stiff leg deadlift mit band', 'band straight leg deadlift', 'band hinge hamstrings'],
  'legs-smith-hack-squat': ['smith hack squat', 'smith machine hack squat', 'smith hack kniebeuge', 'smith machine quad squat', 'gefuehrte hack squat smith'],
  'shoulder-cable-alternate-shoulder-press': ['cable alternate shoulder press', 'alternating cable shoulder press', 'kabel schulterdruecken abwechselnd', 'alternate cable overhead press', 'cable one arm shoulder press alternating']
};

const TRACKING_MODE_MAP = {
  'core-plank': 'time',
  'core-side-plank': 'time',
  'arms-farmers-carry': 'time',
  'legs-toe-raise-walk': 'time',
  'core-hollow-hold': 'time',
  'legs-wall-sit': 'time',
  'back-dead-hang': 'time',
  'core-bear-crawl': 'time',
  'core-suitcase-carry': 'time',
  'core-hollow-rock': 'time',
  'core-reverse-plank': 'time',
  'legs-single-leg-wall-sit': 'time',
  'core-long-lever-plank': 'time',
  'core-v-sit-hold': 'time',
  'core-tuck-l-sit-hold': 'time',
  'legs-sled-push': 'time',
  'legs-sled-drag': 'time',
  'neck-isometric-flexion': 'time',
  'neck-isometric-extension': 'time',
  'neck-isometric-lateral-flexion': 'time',
  'neck-isometric-rotation': 'time',
};

const normalizeText = (value = '') => String(value || '')
  .toLowerCase()
  .replace(/ä/g, 'ae')
  .replace(/ö/g, 'oe')
  .replace(/ü/g, 'ue')
  .replace(/ß/g, 'ss')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9]+/g, ' ')
  .trim();

const unique = (items = []) => Array.from(new Set(items.filter(Boolean)));

const getUsageCount = (exercise, frequencyMap = {}) => Math.max(
  frequencyMap[exercise?.id] || 0,
  frequencyMap[exercise?.name] || 0
);

const getSwapReasonLabels = (exercise, targetExercise, equipmentFilter = []) => {
  const labels = [];
  if (exercise?.subMuscleId && exercise.subMuscleId === targetExercise?.subMuscleId) {
    labels.push('Gleicher Bereich');
  } else if (exercise?.muscle && exercise.muscle === targetExercise?.muscle) {
    labels.push('Gleiche Muskelgruppe');
  }
  if (equipmentFilter.length > 0 && equipmentFilter.includes(exercise?.equipment)) {
    labels.push('Dein Equipment');
  } else if (exercise?.equipment && exercise.equipment === targetExercise?.equipment) {
    labels.push('Gleiches Equipment');
  }
  if (exercise?.type && exercise.type === targetExercise?.type) {
    labels.push(exercise.type === 'compound' ? 'Ähnlicher Reiz' : 'Ähnliche Isolation');
  }
  return labels.slice(0, 3);
};

const scoreSwapOption = (exercise, targetExercise, options = {}) => {
  const equipmentFilter = unique(options.equipmentFilter || []);
  let score = 0;

  if (exercise.subMuscleId && exercise.subMuscleId === targetExercise.subMuscleId) score += 90;
  if (exercise.muscle && exercise.muscle === targetExercise.muscle) score += 42;
  if (equipmentFilter.length > 0 && equipmentFilter.includes(exercise.equipment)) score += 34;
  if (exercise.equipment && exercise.equipment === targetExercise.equipment) score += 18;
  if (exercise.type && exercise.type === targetExercise.type) score += 10;
  if (exercise.type === 'compound') score += 4;

  const usageCount = getUsageCount(exercise, options.frequencyMap);
  if (usageCount > 0) score += Math.min(10, Math.round(Math.log2(usageCount + 1) * 3));

  return score;
};

const looksEnglish = (value = '') => ENGLISH_NAME_HINT.test(value);

const looksGerman = (value = '') => GERMAN_NAME_HINT.test(value);

const compactKey = (value = '') => normalizeText(value).replace(/[^a-z0-9]/g, '');

const SMALL_WORDS = new Set(['mit', 'und', 'am', 'an', 'auf', 'im', 'in', 'ohne', 'zur', 'zum', 'vom', 'von', 'der', 'die', 'das', 'für', 'with', 'and', 'on', 'of']);

// Aliase sind Suchbegriffe (klein, ohne Umlaute). Fuer die Anzeige: Umlaute zurueck und Woerter gross.
// Diphthonge wie "eue"/"aue" und "que" bleiben unveraendert (z. B. "Neue", "Bauer").
export const formatAliasForDisplay = (alias = '') => String(alias || '')
  .trim()
  .split(/\s+/)
  .map((word, index) => {
    const restored = /[äöüß]/i.test(word)
      ? word
      : word
        .replace(/([^aeiouq])ae/gi, '$1ä')
        .replace(/([^aeiouq])oe/gi, '$1ö')
        .replace(/([^aeiouq])ue/gi, '$1ü')
        .replace(/^ae/i, 'Ä')
        .replace(/^oe/i, 'Ö')
        .replace(/^ue/i, 'Ü');
    return { restored, index };
  })
  .map(({ restored }, index) => (
    index > 0 && SMALL_WORDS.has(restored.toLowerCase())
      ? restored.toLowerCase()
      : restored.charAt(0).toUpperCase() + restored.slice(1)
  ))
  .join(' ');

const pickSecondaryName = (exercise) => {
  const aliases = getExerciseAliases(exercise);
  if (aliases.length === 0) return null;
  const titleKeys = [compactKey(exercise.name), compactKey(formatExerciseName(exercise.name))];
  const distinct = (alias) => titleKeys.every((titleKey) => compactKey(alias) !== titleKey && !titleKey.includes(compactKey(alias)));

  let picked = null;
  if (looksEnglish(exercise.name)) {
    picked = aliases.find((alias) => looksGerman(alias) && distinct(alias)) || null;
  } else if (looksGerman(exercise.name)) {
    picked = aliases.find((alias) => looksEnglish(alias) && distinct(alias)) || null;
  } else {
    picked = aliases.find(distinct) || null;
  }
  return picked ? formatAliasForDisplay(picked) : null;
};

export const getExerciseTrackingMode = (exercise) => {
  if (!exercise) return 'reps';
  return exercise.trackingMode || TRACKING_MODE_MAP[exercise.id] || 'reps';
};

export const getExerciseTrackingLabel = (exercise) => (
  getExerciseTrackingMode(exercise) === 'time' ? 'Sekunden' : 'Wiederholungen'
);

export const getExerciseTrackingShortLabel = (exercise) => (
  getExerciseTrackingMode(exercise) === 'time' ? 'Sek.' : 'Wdh.'
);

export const getExerciseAliases = (exercise) => unique([
  ...(exercise.aliases || []),
  ...(SEARCH_ALIAS_MAP[exercise.id] || []),
  ...(mediaQueries[exercise.id] || []),
]);

export const enrichExercise = (exercise) => {
  const aliases = getExerciseAliases(exercise);
  return {
    ...exercise,
    aliases,
    trackingMode: getExerciseTrackingMode(exercise),
    isBodyweight: exercise.equipment === 'bodyweight' || exercise.isBodyweight === true,
  };
};

export const getExerciseDisplayMeta = (exercise) => {
  if (!exercise) return { title: '', secondaryTitle: '' };
  return {
    title: formatExerciseName(exercise.name),
    secondaryTitle: formatGermanText(pickSecondaryName(exercise) || ''),
  };
};

export const buildExerciseSwapOptions = (targetExercise, exercises = [], options = {}) => {
  if (!targetExercise) return [];

  const limit = options.limit || 10;
  const equipmentFilter = unique(options.equipmentFilter || []);
  const excludeIds = new Set([targetExercise.id, ...(options.excludeIds || [])].filter(Boolean));
  const candidates = exercises.filter((exercise) => (
    exercise &&
    !excludeIds.has(exercise.id) &&
    (
      (exercise.subMuscleId && exercise.subMuscleId === targetExercise.subMuscleId) ||
      (exercise.muscle && exercise.muscle === targetExercise.muscle)
    )
  ));
  const equipmentMatched = equipmentFilter.length > 0
    ? candidates.filter((exercise) => equipmentFilter.includes(exercise.equipment))
    : candidates;
  const rankedPool = equipmentMatched.length > 0 ? equipmentMatched : candidates;

  return rankedPool
    .map((exercise) => ({
      ...exercise,
      swapScore: scoreSwapOption(exercise, targetExercise, options),
      swapReasonLabels: getSwapReasonLabels(exercise, targetExercise, equipmentFilter),
    }))
    .sort((a, b) => b.swapScore - a.swapScore || a.name.localeCompare(b.name))
    .slice(0, limit);
};

export const buildExerciseCatalog = (customExercises = []) => {
  const merged = [...customExercises, ...EXERCISE_DB];
  const seen = new Set();

  return merged
    .filter(Boolean)
    .filter((exercise) => {
      if (seen.has(exercise.id)) return false;
      seen.add(exercise.id);
      return true;
    })
    .map(enrichExercise);
};

export const getExerciseSearchTerms = (exercise) => unique([
  exercise.name,
  exercise.muscle,
  SUBMUSCLE_ID_TO_LABEL[exercise.subMuscleId],
  EQUIPMENT_LABELS[exercise.equipment],
  ...getExerciseAliases(exercise),
]);

export const matchesExerciseSearch = (exercise, query) => {
  const normalizedQuery = normalizeText(query);
  if (!normalizedQuery) return true;

  return getExerciseSearchTerms(exercise)
    .map((term) => normalizeText(term))
    .some((term) => term.includes(normalizedQuery));
};

export const filterExercisesByType = (items, typeFilter) => {
  if (!typeFilter || typeFilter === 'all') return items;
  return items.filter((exercise) => exercise.type === typeFilter);
};
