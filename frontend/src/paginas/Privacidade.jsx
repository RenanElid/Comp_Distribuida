import {
  Box,
  Button,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { Link } from 'react-router-dom';

// Public page (works without login), linked from the login screen and from the footer of every page.
// LGPD (Lei 13.709/2018): tell the data subject what is collected, why, who sees it, how it is protected and their rights.

const DADOS = [
  {
    dado: 'Login: email, senha e perfil',
    finalidade: 'Entrar no sistema e liberar só as telas do seu perfil',
  },
  {
    dado: 'Aluno: nome, matrícula, data de nascimento, endereço, contato e responsável',
    finalidade: 'Cadastro escolar e contato com a família',
  },
  {
    dado: 'Documentos do aluno (PDF ou imagem)',
    finalidade: 'Comprovar os dados da matrícula junto à secretaria',
  },
  {
    dado: 'Professor: nome, qualificação, contato e disciplinas',
    finalidade: 'Montar turmas, atribuições e horários',
  },
  {
    dado: 'Vida escolar: matrículas, notas e frequência',
    finalidade: 'Acompanhamento pedagógico, relatórios e avisos ao aluno e ao responsável',
  },
  {
    dado: 'Registro de logins: usuário, perfil, data e hora',
    finalidade: 'Segurança e auditoria de acessos',
  },
];

const ACESSOS = [
  { perfil: 'Administrador (secretaria)', ve: 'Todos os cadastros, documentos dos alunos e auditoria de logins' },
  { perfil: 'Professor', ve: 'Alunos, turmas, horários, notas e frequência. Não vê os documentos dos alunos' },
  { perfil: 'Aluno e responsável', ve: 'Apenas as próprias notificações de notas, frequência e avisos' },
];

const PROTECOES = [
  'Senhas guardadas só como hash bcrypt: ninguém, nem o administrador, consegue ver a senha.',
  'Acesso por token JWT que vale 1 hora, checado em todos os serviços.',
  'Documentos dos alunos criptografados no banco (Fernet: AES com HMAC). Uma cópia do banco sozinha não abre os arquivos.',
  'Links de recuperação de senha valem por tempo limitado, funcionam uma vez só e ficam guardados como hash SHA-256.',
  'Cada serviço tem o próprio banco de dados. Os eventos do Kafka levam só o necessário para cada aviso (ids, nomes, a nota ou a presença), nunca senhas ou documentos.',
  'Todo login fica registrado e pode ser consultado pelo administrador.',
];

const DIREITOS = [
  'Confirmar se tratamos seus dados e ter acesso a eles',
  'Corrigir dados incompletos, errados ou desatualizados',
  'Pedir a eliminação dos dados que não forem obrigatórios por lei',
  'Saber com quem os dados são compartilhados',
  'Pedir a portabilidade dos dados para outra instituição',
];

function Secao({ titulo, children }) {
  return (
    <Box component="section" sx={{ mt: 3 }}>
      <Typography variant="h6" gutterBottom>
        {titulo}
      </Typography>
      {children}
    </Box>
  );
}

function Lista({ itens }) {
  return (
    <Box component="ul" sx={{ pl: 3, my: 0 }}>
      {itens.map((item) => (
        <Typography component="li" variant="body2" key={item} sx={{ mb: 0.5 }}>
          {item}
        </Typography>
      ))}
    </Box>
  );
}

export default function Privacidade() {
  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'grey.100', py: { xs: 2, sm: 4 }, px: 2 }}>
      <Paper sx={{ p: { xs: 2, sm: 4 }, maxWidth: 860, mx: 'auto' }}>
        <Typography variant="h5" gutterBottom>
          Aviso de privacidade
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Como o DistriSchool trata os dados pessoais, de acordo com a Lei Geral de Proteção de Dados (Lei 13.709/2018).
          Este é um projeto acadêmico e os dados de exemplo são fictícios.
        </Typography>

        <Secao titulo="Quais dados tratamos e para quê">
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Dado</TableCell>
                  <TableCell>Finalidade</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {DADOS.map((linha) => (
                  <TableRow key={linha.dado}>
                    <TableCell>{linha.dado}</TableCell>
                    <TableCell>{linha.finalidade}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          <Typography variant="body2" sx={{ mt: 1 }}>
            A escola trata esses dados para cumprir o contrato de matrícula e as obrigações legais de registro escolar.
            Dados de crianças e adolescentes são tratados no melhor interesse deles (art. 14 da LGPD). Pedimos só o
            necessário para cada finalidade.
          </Typography>
        </Secao>

        <Secao titulo="Quem acessa">
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Perfil</TableCell>
                  <TableCell>O que vê</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {ACESSOS.map((linha) => (
                  <TableRow key={linha.perfil}>
                    <TableCell sx={{ whiteSpace: { sm: 'nowrap' } }}>{linha.perfil}</TableCell>
                    <TableCell>{linha.ve}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          <Typography variant="body2" sx={{ mt: 1 }}>
            Os dados não são vendidos nem compartilhados com terceiros.
          </Typography>
        </Secao>

        <Secao titulo="Como protegemos">
          <Lista itens={PROTECOES} />
        </Secao>

        <Secao titulo="Por quanto tempo guardamos">
          <Typography variant="body2">
            Enquanto o aluno estiver vinculado à escola. Quando o cadastro é excluído, as matrículas, notas, frequências
            e documentos dele são apagados e o login é desativado. O registro de logins é mantido para auditoria.
          </Typography>
        </Secao>

        <Secao titulo="Seus direitos (art. 18 da LGPD)">
          <Lista itens={DIREITOS} />
          <Typography variant="body2" sx={{ mt: 1 }}>
            Para exercer qualquer um deles, procure a secretaria da escola ou o encarregado de dados pelo email
            privacidade@distrischool.test.
          </Typography>
        </Secao>

        <Button component={Link} to="/" sx={{ mt: 3 }}>
          Voltar
        </Button>
      </Paper>
    </Box>
  );
}
