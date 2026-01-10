import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState, useMemo } from "react";
import React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Users,
  Share,
  Thermometer,
  Wind,
  Trophy as TrophyIcon,
  Clock,
  AlertTriangle,
  Star,
} from "lucide-react";
import { ArrowDown } from "lucide-react";
import { ArrowUp, ArrowDown } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import RaceCountdown from "@/components/RaceCountdown";
import TrackMap from "@/components/TrackMap";
import AnimatedRaceHeader from "@/components/AnimatedRaceHeader";
import { findStandingForRace } from '@/lib/standings';

interface Participant {
  username: string;
  displayName: string;
  team: string;
  avatar?: string;
  stats: { points: number; wins: number; podiums: number };
  registeredAt: string;
  achievements?: Array<{ name: string }>;
}

interface RaceData {
  id: string | number;
  title?: string;
  name?: string;
  track?: string;
  circuit?: string;
  date: string;
  time: string;
  category?: string;
  laps?: string | number;
  duration?: string | number;
  prize?: string | number;
  trackTemp?: string | number;
  airTemp?: string | number;
  windSpeed?: string | number;
  serverIp?: string;
  serverPort?: string | number;
  fuelRecommendation?: string | number;
  requirement?: string;
  udpEnabled?: string | boolean;
  participants?: Participant[];
  downloads?: { type?: string; url: string; name?: string }[];
}



const RaceDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [race, setRace] = useState<RaceData | null>(null);
  const [loading, setLoading] = useState(true);

  const [selectedParticipant, setSelectedParticipant] = useState<Participant | null>(null);
  const [setupOpen, setSetupOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");
  const [favorites, setFavorites] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const fetchRace = async () => {
      try {
        // Try enriched single-race API first (returns participants with details)
        const enrichedResp = await fetch(`/api/races/${id}/enriched`);
        if (enrichedResp.ok) {
          const enriched = await enrichedResp.json();
          setRace(enriched);
          setLoading(false);
          return;
        }

        // Fallback: fetch all races and find by id (keeps compatibility)
        const listResp = await fetch(`/api/races`);
        if (!listResp.ok) throw new Error(`Failed to fetch races: ${listResp.status}`);
        const races: RaceData[] = await listResp.json();
        const selectedRace = races.find((r) => String(r.id) === String(id));
        if (selectedRace) {
          setRace(selectedRace);
        } else {
          navigate("/races");
        }
      } catch (error) {
        console.error("Erro ao carregar corrida:", error);
        navigate("/races");
      } finally {
        setLoading(false);
      }
    };

    fetchRace();
  }, [id, navigate]);

  const getRaceName = () => race?.name || race?.title || "Corrida";
  const getRaceCircuit = () => race?.circuit || race?.track || "—";

  const formatCategory = (cat?: string, championship?: string) => {
    if (!cat) return '—';
    const key = String(cat).toLowerCase();
    const map: Record<string,string> = {
      formula: 'Formula',
      gt: 'GT',
      stock: 'Stock',
      rally: 'Rally',
      kart: 'Kart',
      historic: 'Historic',
      amateur: 'Amateur',
      endurance: 'Endurance'
    };
    const base = map[key] || (key.charAt(0).toUpperCase() + key.slice(1));
    if (championship && String(championship).toLowerCase().includes('endurance') && base.toLowerCase() !== 'endurance') {
      return `${base} / Endurance`;
    }
    return base;
  };

  const formatFuelLiters = (val?: string | number | null) => {
    if (val === undefined || val === null || val === '') return '—';
    const num = Number(val);
    if (Number.isNaN(num)) return '—';
    const tankCapacity = 100; // default tank capacity (liters) when unspecified
    // Heuristic: if value > 100 assume it's already liters, otherwise treat as percentage
    if (num > 100) return `${Math.round((num + Number.EPSILON) * 10) / 10}`;
    const liters = Math.round(((num / 100) * tankCapacity + Number.EPSILON) * 10) / 10;
    return `${liters}`;
  };

  const formatDateTime = (date: string, time: string) => {
    try {
      const dateObj = new Date(`${date}T${time}`);
      return dateObj.toLocaleDateString("pt-BR", {
        weekday: "short",
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return `${date} às ${time}`;
    }
  };

  const small = (value: string | number | undefined) => {
    if (!value) return "—";
    return String(value);
  };

  const participantsFiltered = useMemo(() => {
    if (!race?.participants) return [];
    return race.participants.filter((p) =>
      (p.displayName || p.username).toLowerCase().includes(searchTerm.toLowerCase()) ||
      (p.team || '').toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [race?.participants, searchTerm]);

  const toggleFavorite = (username: string) => {
    setFavorites((prev) => ({
      ...prev,
      [username]: !prev[username],
    }));
  };

  const challengeParticipant = (participant: Participant | null) => {
    alert(`Desafio enviado para ${participant?.displayName}!`);
  };

  const [activeTab, setActiveTab] = useState<'classification' | 'info' | 'conditions'>('classification');
  const [standings, setStandings] = useState<any[]>([]);
  const [currentUser, setCurrentUser] = useState<string | null>(null);

  useEffect(() => {
    const loadStandings = async () => {
      try {
        const res = await fetch('/api/standings');
        if (!res.ok) return setStandings([]);
        const data = await res.json();
        setStandings(Array.isArray(data) ? data : []);
      } catch (e) {
        console.error('Failed to load standings', e);
        setStandings([]);
      }
    };

    const loadSession = async () => {
      try {
        const res = await fetch('/api/session');
        if (!res.ok) return setCurrentUser(null);
        const data = await res.json();
        setCurrentUser(data?.user?.username || null);
      } catch (e) {
        console.error('Failed to load session', e);
        setCurrentUser(null);
      }
    };

    loadStandings();
    loadSession();
  }, []);

  const refreshRace = async () => {
    if (!id) return;
    try {
      const enrichedResp = await fetch(`/api/races/${id}/enriched`);
      if (enrichedResp.ok) {
        const enriched = await enrichedResp.json();
        setRace(enriched);
      }
    } catch (e) {
      console.error('Failed to refresh race', e);
    }
  };

  const handleRegister = async () => {
    if (!race || !id) return;
    try {
      const res = await fetch(`/api/races/${id}/register`, { method: 'POST', credentials: 'include' });
      if (!res.ok) {
        const err = await res.json().catch(()=>({}));
        console.error('Register failed', err);
        return;
      }
      await refreshRace();
      // refresh standings too
      const sres = await fetch('/api/standings');
      if (sres.ok) { const sdata = await sres.json(); setStandings(Array.isArray(sdata) ? sdata : []); }
    } catch (e) { console.error('Error registering', e); }
  };

  const handleUnregister = async () => {
    if (!race || !id) return;
    try {
      const res = await fetch(`/api/races/${id}/unregister`, { method: 'POST', credentials: 'include' });
      if (!res.ok) {
        console.error('Unregister failed');
        return;
      }
      await refreshRace();
    } catch (e) { console.error('Error unregistering', e); }
  };



  const exportParticipantsCSV = () => {
    if (!race?.participants) return;
    const csv = [
      ["Posição", "Piloto", "Pontos", "Equipe", "Data de Inscrição"],
      ...race.participants.map((p, idx) => [
        idx + 1,
        p.displayName,
        p.stats.points,
        p.team,
        new Date(p.registeredAt).toLocaleDateString("pt-BR"),
      ]),
    ]
      .map((row) => row.join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${getRaceName()}-participantes.csv`;
    a.click();
  };

  // Removed recommendations/strategy panel per request

  // Removed server connection helpers (UDP / live timing removed)

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Carregando corrida...</p>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if (!race) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="flex items-center justify-center min-h-screen">
          <p className="text-muted-foreground">Corrida não encontrada</p>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b0f14]">
      <Header />

      <main className="container py-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <button onClick={() => navigate('/races')} className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition">
              <ArrowLeft className="h-4 w-4" /> Voltar para Corridas
            </button>
            <div className="mt-4">
              <h2 className="text-3xl font-bold text-foreground">{getRaceName()}</h2>
              <div className="mt-2 flex items-center gap-3 text-sm text-muted-foreground">
                <MapPin className="h-4 w-4" /> <span>{getRaceCircuit()}</span>
                <span className="mx-2">•</span>
                <Calendar className="h-4 w-4" /> <span>{formatDateTime(race.date, race.time)}</span>
                <Badge className="ml-3" variant="outline">Próxima</Badge>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Button variant="outline" size="icon"><Share className="h-4 w-4" /></Button>
            {currentUser ? (
              (race.participants || []).some((p: any) => p.username === currentUser) ? (
                <Button className="bg-green-600 hover:bg-green-700 text-white" onClick={handleUnregister}>Inscrito ✓</Button>
              ) : (
                <Button onClick={handleRegister} className="bg-primary text-white">Inscrever</Button>
              )
            ) : (
              <Button onClick={() => window.location.href = '/login'} className="bg-primary text-white">Entrar para inscrever</Button>
            )}
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Left: Live Timing with tabs */}
          <div>
            <Card className="glass-card p-0">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <CardTitle>Live Timing</CardTitle>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => setActiveTab('classification')} className={`px-3 py-1 rounded ${activeTab === 'classification' ? 'bg-primary text-black' : 'bg-transparent text-muted-foreground'}`}>Classificação</button>
                    <button onClick={() => setActiveTab('info')} className={`px-3 py-1 rounded ${activeTab === 'info' ? 'bg-primary text-black' : 'bg-transparent text-muted-foreground'}`}>Info da Corrida</button>
                    <button onClick={() => setActiveTab('conditions')} className={`px-3 py-1 rounded ${activeTab === 'conditions' ? 'bg-primary text-black' : 'bg-transparent text-muted-foreground'}`}>Condições</button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {activeTab === 'classification' && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-left text-xs text-muted-foreground">
                          <th className="p-2">Pos</th>
                          <th className="p-2">Piloto</th>
                          <th className="p-2">Equipe</th>
                          <th className="p-2">Pts</th>
                          <th className="p-2">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(() => {
                          // find the appropriate standing entry for this race (by championship then category)
                          const standingEntry = findStandingForRace(standings, race as any);

                          const prevPosMap: Record<string, number> = {};
                          if (standingEntry && Array.isArray(standingEntry.drivers)) {
                            standingEntry.drivers.forEach((d: any, i: number) => {
                              if (d && d.name) prevPosMap[String(d.name).toLowerCase()] = i + 1;
                              if (d && d.username) prevPosMap[String(d.username).toLowerCase()] = i + 1;
                            });
                          }

                          const enriched = participantsFiltered.map((p) => {
                            // find driver in standings
                            const findDriver = () => {
                              if (!standingEntry || !Array.isArray(standingEntry.drivers)) return null;
                              const drivers = standingEntry.drivers;
                              const nameLower = (n?: string) => (n || '').toLowerCase();
                              // prefer exact match on stored username
                              let d = drivers.find((dr: any) => dr.username && nameLower(dr.username) === nameLower(p.username));
                              if (!d) d = drivers.find((dr: any) => nameLower(dr.name) === nameLower(p.username));
                              if (!d) d = drivers.find((dr: any) => nameLower(dr.name) === nameLower(p.displayName));
                              if (!d) d = drivers.find((dr: any) => (dr.username && nameLower(dr.username).includes(nameLower(p.username))) || nameLower(dr.name).includes(nameLower(p.username)) || nameLower(dr.name).includes(nameLower(p.displayName)));
                              return d || null;
                            };

                            const driverEntry = findDriver();
                            const pts = driverEntry?.points ?? p.stats?.points ?? 0;
                            const teamName = driverEntry?.team ?? p.team ?? '—';
                            const prevPos = driverEntry ? prevPosMap[String(driverEntry.name).toLowerCase()] : undefined;
                            return { participant: p, pts, teamName, prevPos, driverAvatar: driverEntry?.avatar };
                          });

                          // sort by points desc
                          enriched.sort((a, b) => (b.pts ?? 0) - (a.pts ?? 0));

                          return enriched.map((row, idx) => {
                            const p = row.participant;
                            const currentPos = idx + 1;
                            const movement = row.prevPos ? row.prevPos - currentPos : null;
                            return (
                                <tr key={p.username} className={`border-t border-border hover:bg-card-hover ${currentPos <= 3 ? 'bg-gradient-to-r from-yellow-500/6 to-transparent' : ''}`}>
                                  <td className="p-2 font-semibold">{currentPos}{currentPos === 1 ? ' 🥇' : currentPos === 2 ? ' 🥈' : currentPos === 3 ? ' 🥉' : ''}</td>
                                <td className="p-2 flex items-center gap-3">
                                  <div className="flex items-center gap-3">
                                    <Avatar className="h-8 w-8">{p.avatar ? <AvatarImage src={p.avatar} /> : <AvatarFallback>{(p.displayName || p.username).substring(0,2).toUpperCase()}</AvatarFallback>}</Avatar>
                                    <div>
                                      <div className="font-medium flex items-center gap-2">
                                        {movement && movement > 0 && <span className="text-green-400 flex items-center gap-1"><ArrowUp className="h-4 w-4" />{Math.abs(movement)}</span>}
                                        {movement && movement < 0 && <span className="text-yellow-400 flex items-center gap-1"><ArrowDown className="h-4 w-4" />{Math.abs(movement)}</span>}
                                        {!movement && <span className="text-muted-foreground">—</span>}
                                        <span>{p.displayName}</span>
                                      </div>
                                      <div className="text-xs text-muted-foreground">{p.username}</div>
                                    </div>
                                  </div>
                                </td>
                                <td className="p-2">{row.teamName}</td>
                                <td className="p-2 font-semibold">{row.pts}</td>
                                          <td className="p-2">
                                            {currentUser && p.username === currentUser ? (
                                              <Badge variant="outline" className="bg-green-600 text-white">Você</Badge>
                                            ) : null}
                                          </td>
                              </tr>
                            );
                          });
                        })()}
                      </tbody>
                    </table>
                  </div>
                )}

                {activeTab === 'info' && (
                  <div>
                    <RaceCountdown date={race.date} time={race.time} raceName={getRaceName()} />
                  </div>
                )}

                {activeTab === 'conditions' && (
                  <div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div className="p-3 bg-card rounded-lg text-center">
                        <div className="text-xs text-muted-foreground">Temperatura Pista</div>
                        <div className="text-2xl font-bold mt-2">{small(race.trackTemp)}°C</div>
                      </div>
                      <div className="p-3 bg-card rounded-lg text-center">
                        <div className="text-xs text-muted-foreground">Temperatura Ar</div>
                        <div className="text-2xl font-bold mt-2">{small(race.airTemp)}°C</div>
                      </div>
                      <div className="p-3 bg-card rounded-lg text-center">
                        <div className="text-xs text-muted-foreground">Vento</div>
                        <div className="text-2xl font-bold mt-2">{small(race.windSpeed)} km/h</div>
                        {race.windDirection && <div className="text-xs text-muted-foreground">{race.windDirection}</div>}
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right: Event Information */}
          <div>
            <Card className="glass-card overflow-hidden">
              <img src="/assets/images/track-interlagos.jpg" alt="circuit" className="w-full h-44 object-cover" />
              <CardContent>
                <h3 className="text-xl font-semibold">Sobre a Corrida</h3>
                <p className="mt-2 text-sm text-muted-foreground">{race.description || 'Sem descrição disponível para esta corrida.'}</p>
                <div className="mt-4">
                  <RaceCountdown date={race.date} time={race.time} raceName={getRaceName()} />
                </div>
                <div className="mt-4">
                  {currentUser ? (
                    (race.participants || []).some((p: any) => p.username === currentUser) ? (
                      <Button className="w-full bg-green-600 hover:bg-green-700 text-white" onClick={handleUnregister}>Inscrito ✓</Button>
                    ) : (
                      <Button className="w-full bg-primary text-white" onClick={handleRegister}>Inscrever</Button>
                    )
                  ) : (
                    <Button className="w-full bg-primary text-white" onClick={() => window.location.href = '/login'}>Entrar para inscrever</Button>
                  )}
                </div>
                {/* Downloads buttons (from race management) */}
                {race.downloads && race.downloads.length > 0 && (
                  <div className="mt-4">
                    <h4 className="text-sm font-medium mb-2">Downloads</h4>
                    <div className="flex flex-wrap gap-2">
                      {race.downloads.map((d, idx) => {
                        const label = d.name && d.name.trim().length > 0 ? d.name : (d.type === 'track' ? 'Pack de Pista' : d.type === 'car' ? 'Pack de Carro' : 'Download');
                        return (
                          <a key={idx} href={d.url} target="_blank" rel="noopener noreferrer" className="inline-block">
                            <Button variant="outline" size="sm" className="flex items-center gap-2">
                              <ArrowDown className="h-4 w-4" />
                              {label}
                            </Button>
                          </a>
                        );
                      })}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Participants */}
            <Card className="mt-6">
              <CardHeader>
                <CardTitle>Participantes ({race.participants?.length || 0})</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {race.participants?.map((p) => (
                    <div key={p.username} className="flex items-center justify-between p-3 rounded-lg border bg-card-hover">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-10 w-10">{p.avatar ? <AvatarImage src={p.avatar} /> : <AvatarFallback>{(p.displayName || p.username).substring(0,2).toUpperCase()}</AvatarFallback>}</Avatar>
                        <div>
                          <div className="font-medium">{p.displayName}</div>
                          <div className="text-xs text-muted-foreground">{p.username}</div>
                        </div>
                      </div>
                      {currentUser && p.username === currentUser ? (
                        <Badge variant="outline" className="bg-green-600 text-white">Você</Badge>
                      ) : null}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      {/* Participant Details Dialog */}
      <Dialog open={!!selectedParticipant} onOpenChange={(open) => { if (!open) setSelectedParticipant(null); }}>
        <DialogContent>
          {selectedParticipant && (
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <Avatar className="h-16 w-16">
                  <AvatarImage src={selectedParticipant.avatar || undefined} />
                  <AvatarFallback>{selectedParticipant.displayName.substring(0, 2).toUpperCase()}</AvatarFallback>
                </Avatar>
                <div>
                  <h3 className="text-lg font-bold">{selectedParticipant.displayName}</h3>
                  <div className="text-sm text-muted-foreground">{selectedParticipant.username}</div>
                </div>
                <div className="ml-auto text-right">
                  <div className="font-semibold text-lg">{selectedParticipant.stats.points} pts</div>
                  <div className="text-xs text-muted-foreground">
                    {selectedParticipant.stats.wins} vitórias • {selectedParticipant.stats.podiums} pódios
                  </div>
                </div>
              </div>
              <div>
                <h4 className="font-semibold">Conquistas</h4>
                <div className="flex gap-2 mt-2 flex-wrap">
                  {selectedParticipant.achievements && selectedParticipant.achievements.length > 0 ? (
                    selectedParticipant.achievements.map((a, i) => (
                      <div key={i} className="p-2 bg-muted/10 rounded text-sm">
                        {a.name || "Conquista"}
                      </div>
                    ))
                  ) : (
                    <div className="text-sm text-muted-foreground">Nenhuma conquista</div>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  onClick={() => {
                    navigator.clipboard.writeText(selectedParticipant.username);
                    alert("Username copiado");
                  }}
                >
                  Copiar Username
                </Button>
                <Button variant="outline" onClick={() => setSelectedParticipant(null)}>
                  Fechar
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Setup Quick Dialog (unchanged content) */}
      <Dialog open={setupOpen} onOpenChange={(open) => setSetupOpen(open)}>
        <DialogContent>
          <div className="space-y-4 max-w-xl">
            <h3 className="text-lg font-bold">Setup rápido</h3>
            <p className="text-sm text-muted-foreground">Sugestões de setup, pressões e combustível para a corrida. Sem comandos de conexão nesta visão.</p>
            <div className="bg-muted/10 p-3 rounded">
              <div className="mb-2">
                <strong>Combustível recomendado:</strong> {formatFuelLiters(race.fuelRecommendation) || 'Calcular conforme estratégia'} L
              </div>
              <div className="mb-2">
                <strong>Pressão pneus (frente/trás):</strong> 24-26psi / 22-24psi (ajuste conforme temperatura)
              </div>
              <div className="mb-2">
                <strong>Setup sugerido:</strong>
                <pre className="mt-2 p-2 bg-black/5 rounded text-sm">{
                  JSON.stringify({ aero: 'medium', brakeBias: '56%', suspension: 'balanced' }, null, 2)
                }</pre>
              </div>
              <div className="flex gap-2 mt-2">
                <Button onClick={() => { navigator.clipboard.writeText(JSON.stringify({ fuel: race.fuelRecommendation, tyre: 'Medium', notes: 'Use estratégia de 2 paradas' })); alert('Setup copiado'); }}>Copiar Setup</Button>
                <Button variant="outline" onClick={() => { const blob = new Blob([JSON.stringify({ fuel: race.fuelRecommendation, tyre: 'Medium' }, null, 2)], { type: 'application/json' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = `${getRaceName()}-setup.json`; a.click(); }}>Baixar JSON</Button>
              </div>
            </div>
            <div>
              <h4 className="font-semibold">Dicas rápidas</h4>
              <ul className="list-disc pl-5 text-sm text-muted-foreground mt-2 space-y-1">
                <li>Adapte pressão dos pneus conforme a temperatura da pista.</li>
                <li>Prefira compostos mais duros em corridas longas com alta temperatura.</li>
                <li>Planeje paradas e combustível conforme a sugestão de estratégia.</li>
              </ul>
            </div>
            <div className="flex justify-end">
              <Button variant="outline" onClick={() => setSetupOpen(false)}>Fechar</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Footer />
    </div>
  );
};

export default RaceDetail;
