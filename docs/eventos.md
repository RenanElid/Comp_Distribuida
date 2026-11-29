# Eventos do DistriSchool

Este arquivo explica o que cada evento significa para os serviços: quem publica, quem consome e o que acontece quando ele chega.
Como subir o broker, listar tópicos e ler mensagens pelo terminal está em [kafka.md](kafka.md).

## Como funciona

- Cada evento é publicado num tópico do Kafka com o mesmo nome do evento (por exemplo, o tópico `student.deleted`).
- Quem publica usa a função `publicar_evento(topico, dados)` do arquivo `app/eventos.py` de cada serviço.
- O evento só é publicado **depois** que a mudança foi gravada no banco.
- Sem a variável `KAFKA_BOOTSTRAP_SERVERS`, o evento só aparece no log do serviço (é assim que os testes rodam).

Toda mensagem tem o mesmo formato (o "envelope"):

```json
{
  "evento_id": "1eb93a43-debf-41bd-943c-a2f1399ccaf7",
  "tipo": "student.deleted",
  "ocorrido_em": "2026-11-03T21:06:20.512345+00:00",
  "dados": { "aluno_id": 3 }
}
```

- `evento_id`: um UUID diferente para cada evento. O consumidor usa esse id para não processar o mesmo evento duas vezes.
- `tipo`: o nome do evento.
- `ocorrido_em`: data e hora em UTC.
- `dados`: o conteúdo do evento, que muda de um evento para outro (veja abaixo).

Os eventos que viram notificação (`student.created`, `teacher.assigned`, `grade.recorded` e `attendance.recorded`) levam em `dados` o campo `destinatario_usuario_id`: o id, no user-service, de quem deve ser notificado. Quem publica já resolve esse id:
- `student.created`: o usuário do próprio aluno (mensagem de boas-vindas).
- `teacher.assigned`: o usuário do professor.
- `grade.recorded` e `attendance.recorded`: o responsável do aluno (`responsavel_usuario_id`) ou, se ele não tiver responsável, o usuário do próprio aluno. O acadêmico consulta o alunos-service para descobrir. Se o alunos-service estiver fora, a nota ou a frequência é gravada do mesmo jeito e o evento sai com `destinatario_usuario_id: null`.

## Tabela dos eventos

| Evento | Quem publica | Quando | Quem consome | O que o consumidor faz |
|---|---|---|---|---|
| `user.logged` | user-service | Depois de um login válido | comunicacao-service | Grava o login na tabela `auditoria_logins` |
| `student.created` | alunos-service | Depois de cadastrar um aluno | comunicacao-service | Cria a notificação `BOAS_VINDAS` para o aluno |
| `student.deleted` | alunos-service | Depois de excluir um aluno | academico-service | Apaga as matrículas do aluno (e as notas e frequências delas) |
| `class.deleted` | administrativo-service | Depois de excluir uma turma | academico-service | Apaga as matrículas da turma (e as notas e frequências delas) |
| `teacher.assigned` | administrativo-service | Depois de atribuir um professor a uma disciplina numa turma | comunicacao-service | Cria a notificação `PROFESSOR_ATRIBUIDO` para o professor |
| `schedule.updated` | administrativo-service | Depois de criar ou remover um horário de aula | (sincronização, futuro) | — |
| `grade.recorded` | academico-service | Depois de lançar uma nota | comunicacao-service | Cria a notificação `NOTA_LANCADA` para o responsável (ou o aluno) |
| `attendance.recorded` | academico-service | Depois de registrar uma frequência | comunicacao-service | Cria a notificação `FREQUENCIA_REGISTRADA` para o responsável (ou o aluno) |

## O consumidor do acadêmico

- Fica em `services/academico-service/app/consumidor.py`.
- Lê os tópicos `student.deleted` e `class.deleted` com o grupo `academico-service`.
- Roda numa thread que o `main.py` liga quando o serviço sobe, só se `KAFKA_BOOTSTRAP_SERVERS` estiver configurado.
- Começa do evento mais antigo que ainda não leu (`auto.offset.reset = earliest`). Se o acadêmico estiver fora do ar quando um aluno for excluído, o evento fica esperando no Kafka e é processado assim que o serviço volta.
- Processar o mesmo evento duas vezes não dá erro: na segunda vez não há mais matrícula para apagar.
- Uma mensagem com JSON inválido, ou que dá erro ao ser tratada, é registrada no log, e o consumidor segue para a próxima.
- Cada evento recebido aparece no log assim: `Evento student.deleted recebido: {'aluno_id': 3}`.

## O consumidor do comunicacao

- Fica em `services/comunicacao-service/app/consumidor.py`.
- Lê os tópicos `grade.recorded`, `attendance.recorded`, `teacher.assigned`, `student.created` e `user.logged` com o grupo `comunicacao-service`, a partir do evento mais antigo que ainda não leu.
- O `user.logged` não vira notificação: vai para a auditoria (`auditoria_service.py`), que grava o login em `auditoria_logins` com o mesmo controle de `eventos_processados`.
- Para cada evento, grava a notificação para o `destinatario_usuario_id` e grava o `evento_id` na tabela `eventos_processados`, na mesma transação.
- Se o `evento_id` já está em `eventos_processados`, o evento é ignorado. Assim, ler o mesmo evento duas vezes não cria notificação repetida.
- Evento sem `evento_id` (dos que foram publicados antes dessa mudança) é ignorado. Evento com `destinatario_usuario_id: null` é marcado como processado, mas não gera notificação.

## Exemplo de cada evento

Os campos de `dados` são os que o código publica hoje.

### user.logged

Publicado pelo user-service (`auth_service.py`).

```json
{
  "tipo": "user.logged",
  "ocorrido_em": "2026-11-03T21:05:58.104213+00:00",
  "dados": { "usuario_id": 1, "perfil": "ADMIN" }
}
```

Consumido pelo comunicacao-service, que grava o login em `auditoria_logins`. Os logins aparecem em `GET /api/auditoria/logins` (só ADMIN).

### student.created

Publicado pelo alunos-service (`aluno_service.py`).

```json
{
  "tipo": "student.created",
  "ocorrido_em": "2026-11-03T21:10:02.731904+00:00",
  "dados": {
    "aluno_id": 11,
    "usuario_id": 17,
    "nome": "Aluno Novo",
    "responsavel_usuario_id": 16,
    "destinatario_usuario_id": 17
  }
}
```

Consumido pelo comunicacao-service, que cria a notificação `Boas-vindas ao DistriSchool, Aluno Novo! Seu cadastro de aluno foi criado.` para o aluno.

### student.deleted

Publicado pelo alunos-service (`aluno_service.py`). Consumido pelo academico-service.

```json
{
  "evento_id": "1eb93a43-debf-41bd-943c-a2f1399ccaf7",
  "tipo": "student.deleted",
  "ocorrido_em": "2026-11-03T21:06:20.512345+00:00",
  "dados": { "aluno_id": 3 }
}
```

### class.deleted

Publicado pelo administrativo-service (`turma_service.py`). Consumido pelo academico-service.

```json
{
  "tipo": "class.deleted",
  "ocorrido_em": "2026-11-03T21:12:45.019876+00:00",
  "dados": { "turma_id": 2 }
}
```

### teacher.assigned

Publicado pelo administrativo-service (`atribuicao_service.py`).

```json
{
  "tipo": "teacher.assigned",
  "ocorrido_em": "2026-11-03T21:14:10.402981+00:00",
  "dados": {
    "professor_id": 2,
    "turma_id": 1,
    "disciplina_id": 3,
    "turma_nome": "9o Ano A",
    "disciplina_nome": "História",
    "destinatario_usuario_id": 4
  }
}
```

A notificação sai assim: `Você foi atribuído à disciplina História na turma 9o Ano A`.

### schedule.updated

Publicado pelo administrativo-service (`horario_service.py`). O campo `acao` diz se o horário foi `CRIADO` ou `REMOVIDO`.

```json
{
  "tipo": "schedule.updated",
  "ocorrido_em": "2026-11-28T21:05:33.118204+00:00",
  "dados": {
    "acao": "CRIADO",
    "horario_id": 7,
    "turma_id": 1,
    "disciplina_id": 3,
    "professor_id": 2,
    "dia_semana": 1,
    "hora_inicio": "07:00",
    "hora_fim": "08:00"
  }
}
```

### grade.recorded

Publicado pelo academico-service (`nota_service.py`).

```json
{
  "tipo": "grade.recorded",
  "ocorrido_em": "2026-11-03T21:15:33.887120+00:00",
  "dados": {
    "nota_id": 1,
    "matricula_id": 4,
    "disciplina_id": 1,
    "descricao": "AV1",
    "valor": 8.5,
    "aluno_id": 1,
    "aluno_nome": "Ana Souza",
    "disciplina_nome": "Matemática",
    "destinatario_usuario_id": 16
  }
}
```

A notificação sai assim: `Nova nota de Ana Souza em Matemática: 8,5 (AV1)`. O acadêmico busca o nome do aluno no alunos-service (na mesma consulta do destinatário) e o nome da disciplina no administrativo. Se um deles estiver fora, o campo sai `null` e a mensagem fica `Nova nota lançada: 8,5 (AV1)`.

### attendance.recorded

Publicado pelo academico-service (`frequencia_service.py`).

```json
{
  "tipo": "attendance.recorded",
  "ocorrido_em": "2026-11-03T21:16:05.220347+00:00",
  "dados": {
    "frequencia_id": 1,
    "matricula_id": 4,
    "data": "2026-11-03",
    "situacao": "PRESENTE",
    "aluno_id": 1,
    "aluno_nome": "Ana Souza",
    "destinatario_usuario_id": 16
  }
}
```

A notificação sai assim: `Frequência de Ana Souza em 03/11/2026: presente`. Sem o nome (alunos-service fora), fica `Frequência de 03/11/2026: presente`.

A chamada da turma inteira (`POST /frequencias/chamada`) publica um `attendance.recorded` para cada aluno registrado.
