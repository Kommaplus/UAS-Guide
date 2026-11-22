Name: harbour-uasguide
Summary: UAS operation category guide based on SORA 2.5
Version: 0.1.0
Release: 1
License: BSD-3-Clause
URL: https://github.com/Kommaplus/UAS-Guide
Source0: %{name}-%{version}.tar.gz

BuildRequires:  qt5-qtdeclarative-devel
Requires:       sailfishsilica-qt5 >= 0.10.26
BuildArch:      noarch

%description
Walkthrough tool for UAS Open category checks and (in later versions)
SORA 2.5 specific-category risk assessment guidance.

%prep
%setup -q -n %{name}-%{version}

%build

%install
rm -rf %{buildroot}
mkdir -p %{buildroot}/usr/share/%{name}
cp -R qml %{buildroot}/usr/share/%{name}/qml
# The sailfish-qml launcher requires the main QML file to be named after the package
mv %{buildroot}/usr/share/%{name}/qml/UASGuideMain.qml %{buildroot}/usr/share/%{name}/qml/harbour-uasguide.qml
install -m 644 icons/86.png %{buildroot}/usr/share/%{name}/86.png
mkdir -p %{buildroot}%{_datadir}/applications
install -m 644 packaging/harbour-uasguide.desktop %{buildroot}%{_datadir}/applications/

%files
%defattr(-,root,root,-)
/usr/share/%{name}
%{_datadir}/applications/%{name}.desktop

%changelog
* Sun Nov 22 2026 Peter Laustsen <peter@kommaplus.dk> 0.1.0-1
- Initial release: UAS Open category check (A1/A2/A3)
