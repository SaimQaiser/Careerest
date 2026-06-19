import { useState } from 'react';
import {
  Box, Drawer, List, ListItemButton, ListItemIcon, ListItemText, Toolbar, AppBar,
  IconButton, Avatar, Menu, MenuItem, Typography, Divider, Container, Chip, Collapse, useMediaQuery,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { Link as RouterLink, useLocation, useNavigate, Outlet } from 'react-router-dom';
import MenuRoundedIcon from '@mui/icons-material/MenuRounded';
import SpaceDashboardRoundedIcon from '@mui/icons-material/SpaceDashboardRounded';
import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import WorkspacesRoundedIcon from '@mui/icons-material/WorkspacesRounded';
import VideogameAssetRoundedIcon from '@mui/icons-material/VideogameAssetRounded';
import BoltRoundedIcon from '@mui/icons-material/BoltRounded';
import RouteRoundedIcon from '@mui/icons-material/RouteRounded';
import InsightsRoundedIcon from '@mui/icons-material/InsightsRounded';
import EmojiEventsRoundedIcon from '@mui/icons-material/EmojiEventsRounded';
import PersonRoundedIcon from '@mui/icons-material/PersonRounded';
import SettingsRoundedIcon from '@mui/icons-material/SettingsRounded';
import AdminPanelSettingsRoundedIcon from '@mui/icons-material/AdminPanelSettingsRounded';
import WorkRoundedIcon from '@mui/icons-material/WorkRounded';
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded';
import ExploreOutlinedIcon from '@mui/icons-material/ExploreOutlined';
import FactCheckRoundedIcon from '@mui/icons-material/FactCheckRounded';
import BadgeRoundedIcon from '@mui/icons-material/BadgeRounded';
import TerminalRoundedIcon from '@mui/icons-material/TerminalRounded';
import EngineeringRoundedIcon from '@mui/icons-material/EngineeringRounded';
import PsychologyRoundedIcon from '@mui/icons-material/PsychologyRounded';
import ExpandLessRoundedIcon from '@mui/icons-material/ExpandLessRounded';
import ExpandMoreRoundedIcon from '@mui/icons-material/ExpandMoreRounded';
import { tokens } from '../../theme/theme.js';
import { useAuthStore } from '../../store/authStore.js';

const DRAWER_WIDTH = 256;

const NAV = [
  {
    section: 'Explore',
    items: [
      { label: 'Dashboard', to: '/app', icon: <SpaceDashboardRoundedIcon /> },
      { label: 'Career Matches', to: '/app/matches', icon: <WorkspacesRoundedIcon /> },
      { label: 'AI Assessment', to: '/assessment', icon: <AutoAwesomeRoundedIcon /> },
      { label: 'Simulation', to: '/app/simulation', icon: <VideogameAssetRoundedIcon /> },
      {
        label: 'Pre-screening', to: '/app/prescreen', icon: <FactCheckRoundedIcon />,
        children: [
          { label: 'HR Assessment', to: '/app/prescreen/hr-assessment', icon: <BadgeRoundedIcon /> },
          { label: 'Coding Exercise', to: '/app/prescreen/coding', icon: <TerminalRoundedIcon /> },
          { label: 'Technical Scenario', to: '/app/prescreen/technical', icon: <EngineeringRoundedIcon /> },
          { label: 'Cognitive Ability', to: '/app/prescreen/cognitive', icon: <PsychologyRoundedIcon /> },
        ],
      },
    ],
  },
  {
    section: 'Journey',
    items: [
      { label: 'Events', to: '/app/events', icon: <BoltRoundedIcon />, soon: true },
      { label: 'Roadmap', to: '/app/roadmap', icon: <RouteRoundedIcon />, soon: true },
      { label: 'Analytics', to: '/app/analytics', icon: <InsightsRoundedIcon />, soon: true },
      { label: 'Achievements', to: '/app/achievements', icon: <EmojiEventsRoundedIcon />, soon: true },
    ],
  },
  {
    section: 'Account',
    items: [
      { label: 'Profile', to: '/app/profile', icon: <PersonRoundedIcon /> },
      { label: 'Settings', to: '/app/settings', icon: <SettingsRoundedIcon /> },
    ],
  },
];

function Brand() {
  return (
    <Box component={RouterLink} to="/app" sx={{ display: 'flex', alignItems: 'center', gap: 1.2, textDecoration: 'none', color: tokens.text, px: 1 }}>
      <Box sx={{ width: 38, height: 38, borderRadius: '12px', bgcolor: tokens.buttonPrimary, color: '#fff', display: 'grid', placeItems: 'center' }}>
        <ExploreOutlinedIcon fontSize="small" />
      </Box>
      <Box>
        <Typography sx={{ fontFamily: '"Plus Jakarta Sans", sans-serif', fontWeight: 800, fontSize: '1.05rem', lineHeight: 1 }}>
          CareerVerse
        </Typography>
        <Typography sx={{ fontSize: '0.68rem', color: 'text.secondary', fontWeight: 600, letterSpacing: '0.12em' }}>
          AI PORTAL
        </Typography>
      </Box>
    </Box>
  );
}

function NavLink({ item, active, depth = 0, onNavigate }) {
  return (
    <ListItemButton
      component={RouterLink}
      to={item.to}
      onClick={onNavigate}
      sx={{
        mx: 1.5, my: 0.25, borderRadius: 2.5, py: 0.9, pl: 2 + depth * 2,
        color: active ? tokens.buttonPrimary : tokens.text,
        bgcolor: active ? tokens.bgSecondary : 'transparent',
        '&:hover': { bgcolor: tokens.bgSecondary },
      }}
    >
      <ListItemIcon sx={{ minWidth: 38, color: active ? tokens.buttonPrimary : 'text.secondary' }}>
        {item.icon}
      </ListItemIcon>
      <ListItemText primaryTypographyProps={{ fontWeight: active ? 700 : 500, fontSize: depth ? '0.86rem' : '0.92rem' }} primary={item.label} />
      {item.soon && <Chip label="Soon" size="small" sx={{ height: 18, fontSize: '0.6rem', bgcolor: tokens.bgPrimary }} />}
    </ListItemButton>
  );
}

function NavGroupItem({ item, pathname, onNavigate }) {
  const childActive = pathname.startsWith(item.to);
  const [open, setOpen] = useState(childActive);

  return (
    <>
      <ListItemButton
        onClick={() => setOpen((o) => !o)}
        sx={{
          mx: 1.5, my: 0.25, borderRadius: 2.5, py: 0.9,
          color: childActive ? tokens.buttonPrimary : tokens.text,
          bgcolor: childActive ? tokens.bgSecondary : 'transparent',
          '&:hover': { bgcolor: tokens.bgSecondary },
        }}
      >
        <ListItemIcon sx={{ minWidth: 38, color: childActive ? tokens.buttonPrimary : 'text.secondary' }}>
          {item.icon}
        </ListItemIcon>
        <ListItemText primaryTypographyProps={{ fontWeight: childActive ? 700 : 500, fontSize: '0.92rem' }} primary={item.label} />
        {open ? <ExpandLessRoundedIcon fontSize="small" /> : <ExpandMoreRoundedIcon fontSize="small" />}
      </ListItemButton>
      <Collapse in={open} timeout="auto" unmountOnExit>
        <List dense disablePadding>
          {item.children.map((child) => (
            <NavLink
              key={child.to}
              item={child}
              depth={1}
              active={pathname === child.to || pathname.startsWith(`${child.to}/`)}
              onNavigate={onNavigate}
            />
          ))}
        </List>
      </Collapse>
    </>
  );
}

function SidebarContent({ pathname, onNavigate, nav }) {
  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Toolbar sx={{ px: 1 }}><Brand /></Toolbar>
      <Divider sx={{ borderColor: tokens.border }} />
      <Box sx={{ flex: 1, overflowY: 'auto', py: 1.5 }}>
        {nav.map((group) => (
          <Box key={group.section} sx={{ mb: 1.5 }}>
            <Typography sx={{ px: 2.5, py: 0.5, fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.12em', color: 'text.secondary' }}>
              {group.section.toUpperCase()}
            </Typography>
            <List dense disablePadding>
              {(() => {
                const plainTos = group.items.filter((i) => !i.children).map((i) => i.to);
                const matches = (to) => pathname === to || (to !== '/app' && pathname.startsWith(`${to}/`));
                return group.items.map((item) => {
                  if (item.children) {
                    return <NavGroupItem key={item.to} item={item} pathname={pathname} onNavigate={onNavigate} />;
                  }
                  // Most-specific sibling wins, so a parent path (e.g. /app/admin) doesn't
                  // also light up when a deeper sibling (/app/admin/prescreening) is active.
                  const active = matches(item.to)
                    && !plainTos.some((o) => o !== item.to && o.length > item.to.length && o.startsWith(item.to) && matches(o));
                  return <NavLink key={item.to} item={item} active={active} onNavigate={onNavigate} />;
                });
              })()}
            </List>
          </Box>
        ))}
      </Box>
    </Box>
  );
}

export default function PortalLayout() {
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'));
  const [mobileOpen, setMobileOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState(null);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();

  const nav = user?.is_admin
    ? [
        ...NAV,
        {
          section: 'Admin',
          items: [
            { label: 'Admin Studio', to: '/app/admin', icon: <AdminPanelSettingsRoundedIcon /> },
            { label: 'Job Postings', to: '/app/admin/postings', icon: <WorkRoundedIcon /> },
          ],
        },
      ]
    : NAV;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const initials = (user?.name || 'U').split(' ').map((s) => s[0]).slice(0, 2).join('').toUpperCase();

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: tokens.bgPrimary }}>
      {/* Sidebar */}
      <Box component="nav" sx={{ width: { md: DRAWER_WIDTH }, flexShrink: { md: 0 } }}>
        {isDesktop ? (
          <Drawer
            variant="permanent"
            open
            PaperProps={{ sx: { width: DRAWER_WIDTH, borderRight: `1px solid ${tokens.border}`, bgcolor: 'rgba(255,255,255,0.65)', backdropFilter: 'blur(12px)' } }}
          >
            <SidebarContent pathname={pathname} nav={nav} />
          </Drawer>
        ) : (
          <Drawer
            variant="temporary"
            open={mobileOpen}
            onClose={() => setMobileOpen(false)}
            ModalProps={{ keepMounted: true }}
            PaperProps={{ sx: { width: DRAWER_WIDTH } }}
          >
            <SidebarContent pathname={pathname} nav={nav} onNavigate={() => setMobileOpen(false)} />
          </Drawer>
        )}
      </Box>

      {/* Main column */}
      <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <AppBar position="sticky" sx={{ bgcolor: 'rgba(234,244,246,0.8)', backdropFilter: 'blur(8px)', borderBottom: `1px solid ${tokens.border}` }}>
          <Toolbar sx={{ gap: 1 }}>
            {!isDesktop && (
              <IconButton edge="start" onClick={() => setMobileOpen(true)} sx={{ color: tokens.text }}>
                <MenuRoundedIcon />
              </IconButton>
            )}
            <Box sx={{ flex: 1 }} />
            <IconButton onClick={(e) => setAnchorEl(e.currentTarget)} sx={{ p: 0.5 }}>
              <Avatar sx={{ width: 36, height: 36, bgcolor: tokens.buttonPrimary, fontSize: '0.85rem', fontWeight: 700 }}>
                {initials}
              </Avatar>
            </IconButton>
            <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={() => setAnchorEl(null)} transformOrigin={{ horizontal: 'right', vertical: 'top' }} anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}>
              <Box sx={{ px: 2, py: 1 }}>
                <Typography sx={{ fontWeight: 700 }}>{user?.name}</Typography>
                <Typography variant="body2" color="text.secondary">{user?.email}</Typography>
              </Box>
              <Divider />
              <MenuItem component={RouterLink} to="/app/profile" onClick={() => setAnchorEl(null)}>
                <ListItemIcon><PersonRoundedIcon fontSize="small" /></ListItemIcon> Profile
              </MenuItem>
              <MenuItem onClick={handleLogout}>
                <ListItemIcon><LogoutRoundedIcon fontSize="small" /></ListItemIcon> Log out
              </MenuItem>
            </Menu>
          </Toolbar>
        </AppBar>

        <Box component="main" sx={{ flex: 1 }}>
          <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 } }}>
            <Outlet />
          </Container>
        </Box>
      </Box>
    </Box>
  );
}
