// bodies <jobs.txt> <cmudict.txt.gz>   one line = one voice: out.f32 TAB body TAB f0 TAB breathiness TAB tension TAB rate TAB text -> 48 kHz float32, one channel
// bodies --formants <bodies.txt>       one line = one body -> its resonances F1-F4 in Hz for every vowel of the table, from the engine's own airway in the frequency domain
// body = male|female,size,pharynx,tongue radius,lip width,fold length,open phase (the engine's own numbers; size multiplies the whole tract)
use chimera::airway::frequency::{find_peaks, transfer_function};
use chimera::anatomy::human::*;
use chimera::phonetics::english::EnglishG2P;
use chimera::phonetics::planner::{PhraseInput, PlanOptions, plan_phrases, vowel_table};
use chimera::voice::human_airway::HumanAirway;
use chimera::voice::human_voice::{HumanVoice, SourcePatch};
use std::io::Read;

const FS: f64 = 48000.0;

fn body(s: &str) -> (HumanBody, &str) {
    let q: Vec<&str> = s.split(',').collect();
    let n: Vec<f64> = q[1..].iter().map(|v| v.parse().unwrap()).collect();
    let mut b = if q[0] == "female" { BODY_FEMALE } else { BODY_MALE };
    (b.scale, b.pharynx, b.tongue_radius, b.lip_width, b.fold_length, b.open_phase) = (n[0], n[1], n[2], n[3], n[4], n[5]);
    (b, q[0])
}

fn main() {
    let a: Vec<String> = std::env::args().skip(1).collect();
    if a[0] == "--formants" {
        let n = 3000;
        let freqs: Vec<f64> = (0..n).map(|i| 120.0 + 6880.0 * i as f64 / (n - 1) as f64).collect();
        for line in std::fs::read_to_string(&a[1]).unwrap().lines() {
            let (b, name) = body(line);
            let mut air = HumanAirway::new(96000.0, b);
            for ipa in ["i", "ɪ", "e", "ɛ", "æ", "ɑ", "ɔ", "o", "ʊ", "u", "ʌ", "ə", "ɝ"] {
                let Some(v) = vowel_table()[name].get(ipa) else { continue };
                air.apply(&v.artic.apply_to(&NEUTRAL), 0.0);
                let el = air.net.linear_elements();
                let h = transfer_function(&el, air.pharynx.first_node(), &freqs, &[air.glottis_port]);
                let p: Vec<String> = find_peaks(&freqs, &h.mag, 150.0).iter().take(5).map(|p| format!("{:.1}", p.freq)).collect();
                println!("{line}\t{ipa}\t{}", p.join(" "));
            }
        }
        return;
    }
    let mut text = String::new();
    flate2::read::GzDecoder::new(&std::fs::read(&a[1]).unwrap()[..]).read_to_string(&mut text).unwrap();
    let mut g = EnglishG2P::new();
    g.load_dict(&text);
    for line in std::fs::read_to_string(&a[0]).unwrap().lines() {
        let p: Vec<&str> = line.split('\t').collect();
        if p.len() < 7 || std::path::Path::new(p[0]).exists() { continue; }
        let (b, name) = body(p[1]);
        let v = |k: usize| p[k].parse::<f64>().unwrap();
        let mut voice = HumanVoice::new(FS, b, 2);
        voice.set_source(&SourcePatch { f0: Some(v(2)), breathiness: Some(v(3)), tension: Some(v(4)), ..Default::default() });
        let inputs: Vec<PhraseInput> = g.to_phrases(p[6]).iter().map(|q| PhraseInput { segments: q.segments.clone(), intonation: Some(q.intonation), pause: Some(q.pause) }).collect();
        let plan = plan_phrases(&inputs, &PlanOptions { body: name.into(), t0: 0.05, f0: Some(v(2)), rate: Some(v(5)), english_speech: true, ..Default::default() });
        voice.schedule(&plan.gestures);
        let mut out = vec![0f32; (FS * (plan.end + 0.3)).round() as usize];
        for bl in out.chunks_mut(128) { voice.render(bl); }
        std::fs::write(p[0], out.iter().flat_map(|x| x.to_le_bytes()).collect::<Vec<u8>>()).unwrap();
    }
}
