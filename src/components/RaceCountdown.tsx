import { useEffect, useState } from "react";
import { Clock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface RaceCountdownProps {
  date: string;
  time: string;
  raceName: string;
}

const RaceCountdown = ({ date, time, raceName }: RaceCountdownProps) => {
  const [timeLeft, setTimeLeft] = useState<{
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
    totalSeconds: number;
    started: boolean;
  } | null>(null);

  useEffect(() => {
    const calculateTimeLeft = () => {
      try {
        const raceDateTime = new Date(`${date}T${time}`);
        const now = new Date();
        const difference = raceDateTime.getTime() - now.getTime();

        if (difference <= 0) {
          setTimeLeft({
            days: 0,
            hours: 0,
            minutes: 0,
            seconds: 0,
            totalSeconds: 0,
            started: true,
          });
        } else {
          const days = Math.floor(difference / (1000 * 60 * 60 * 24));
          const hours = Math.floor((difference / (1000 * 60 * 60)) % 24);
          const minutes = Math.floor((difference / 1000 / 60) % 60);
          const seconds = Math.floor((difference / 1000) % 60);

          setTimeLeft({
            days,
            hours,
            minutes,
            seconds,
            totalSeconds: Math.floor(difference / 1000),
            started: false,
          });
        }
      } catch (error) {
        console.error("Erro ao calcular tempo restante:", error);
      }
    };

    calculateTimeLeft();
    const timer = setInterval(calculateTimeLeft, 1000);

    return () => clearInterval(timer);
  }, [date, time]);

  if (!timeLeft) {
    return null;
  }

  const getTimerColor = () => {
    if (timeLeft.started) return "bg-red-500/10 border-red-500/30";
    if (timeLeft.totalSeconds < 3600) return "bg-orange-500/10 border-orange-500/30"; // Menos de 1 hora
    if (timeLeft.totalSeconds < 86400) return "bg-yellow-500/10 border-yellow-500/30"; // Menos de 1 dia
    return "bg-green-500/10 border-green-500/30"; // Mais de 1 dia
  };

  const getTimerTextColor = () => {
    if (timeLeft.started) return "text-red-600";
    if (timeLeft.totalSeconds < 3600) return "text-orange-600";
    if (timeLeft.totalSeconds < 86400) return "text-yellow-600";
    return "text-green-600";
  };

  return (
    <Card className={`border-2 ${getTimerColor()}`}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Clock className="h-5 w-5" />
          Próxima Corrida
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="text-center">
          <p className="text-sm text-muted-foreground mb-4">{raceName}</p>

          {timeLeft.started ? (
            <div className={`text-3xl font-bold ${getTimerTextColor()}`}>
              ⚡ CORRIDA INICIADA!
            </div>
          ) : (
            <div className="space-y-6">
              <div className="grid grid-cols-4 gap-2">
                {[
                  { value: timeLeft.days, label: "Dias" },
                  { value: timeLeft.hours, label: "Horas" },
                  { value: timeLeft.minutes, label: "Min" },
                  { value: timeLeft.seconds, label: "Seg" },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="bg-muted/50 rounded-lg p-3 border border-muted"
                  >
                    <div className={`text-2xl font-bold ${getTimerTextColor()}`}>
                      {String(item.value).padStart(2, "0")}
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">
                      {item.label}
                    </div>
                  </div>
                ))}
              </div>

              <div className="text-sm text-muted-foreground">
                {timeLeft.totalSeconds < 3600 && (
                  <p className="animate-pulse font-semibold text-orange-600">
                    ⏰ Saída em breve!
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default RaceCountdown;
