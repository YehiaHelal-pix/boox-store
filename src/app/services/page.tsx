import { ServiceScenes } from '@/components/service-scenes';
import { scenes } from '@/lib/service-scenes-data';
import { StorePageShell } from '@/components/store-page-shell';

export default function ServicesPage() {
  return <StorePageShell><ServiceScenes>{scenes.map((scene, index) => <section className="service-scene" key={scene.mark}><div className="scene-content">{index !== 1 && <><span className="scene-number">{scene.mark}</span><p className="section-kicker">طلباتك</p></>}<h1>{scene.title}</h1><p>{scene.subtitle}</p>{index !== 1 && <div className={`scene-art scene-art-${index + 1}`} aria-hidden="true"><span /></div>}</div></section>)}</ServiceScenes></StorePageShell>;
}
