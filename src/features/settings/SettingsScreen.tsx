import { useState } from 'react';
import { FlaskConical, Trash2 } from 'lucide-react';
import type { Luna } from '../../data/useLuna';
import { Button, Card, PageTitle } from '../../ui/components';
import { CycleSettings } from './CycleSettings';

export function SettingsScreen({ luna, toast }: { luna: Luna; toast: (m: string) => void }) {
  const [confirm, setConfirm] = useState(false);
  return (
    <>
      <PageTitle kicker="Réglages" title="Paramètres" />
      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
        <Card>
          <h2 className="font-serif text-[22px] text-ink">Paramètres du cycle</h2>
          <CycleSettings luna={luna} />
        </Card>
        <div className="space-y-4">
          <Card>
            <h2 className="font-serif text-[22px] text-ink">Données de démonstration</h2>
            <p className="mt-2 text-[14px] leading-relaxed text-muted">
              {luna.demoCount
                ? `${luna.demoCount} journées fictives sont affichées pour illustrer l’application. Elles ne correspondent à aucune donnée réelle.`
                : 'Aucune donnée de démonstration n’est affichée.'}
            </p>
            {luna.demoCount ? (
              <Button variant="soft" className="mt-4" onClick={() => { luna.removeDemo(); toast('Données de démonstration supprimées'); }}>
                <Trash2 size={17} /> Supprimer la démonstration
              </Button>
            ) : (
              <Button variant="soft" className="mt-4" onClick={() => { luna.addDemo(); toast('Données de démonstration ajoutées'); }}>
                <FlaskConical size={17} /> Afficher des données de démonstration
              </Button>
            )}
          </Card>
          <Card>
            <h2 className="font-serif text-[22px] text-ink">Mes données</h2>
            <p className="mt-2 text-[14px] leading-relaxed text-muted">
              Vos données sont enregistrées uniquement sur cet appareil, dans cette application. Aucun compte, aucun serveur.
            </p>
            {confirm ? (
              <div className="mt-4 flex flex-wrap gap-2">
                <Button onClick={() => { luna.resetAll(); setConfirm(false); toast('Toutes les données ont été effacées'); }}>Oui, tout effacer</Button>
                <Button variant="ghost" onClick={() => setConfirm(false)}>Annuler</Button>
              </div>
            ) : (
              <Button variant="danger" className="-ml-3 mt-3" onClick={() => setConfirm(true)}>Effacer toutes mes données</Button>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
