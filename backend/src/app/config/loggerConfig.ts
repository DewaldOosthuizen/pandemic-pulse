import { LogLevel } from 'typescript-logging';
import { Log4TSProvider, Logger } from 'typescript-logging-log4ts-style';

const provider = Log4TSProvider.createProvider('Covid-19-hub-backend', {
  /* Specify the various group expressions to match against */
  groups: [
    {
      expression: /model.+/,
      level: LogLevel.Debug /* This group will log on debug instead */,
    },
    {
      expression: /.+/,
      level: LogLevel.Info /* This group will log on debug instead */,
    },
  ],
});

export function getLogger(name: string): Logger {
  return provider.getLogger(name);
}
